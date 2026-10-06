import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import File from '../models/File.js';
import { generateId, generateNumericId } from '../utils/generateId.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

/**
 * Helper to safely delete file from uploads directory
 */
const unlinkAsync = async (fileName) => {
  if (!fileName) return;
  const filePath = path.join(UPLOADS_DIR, fileName);
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(`Failed to delete file ${fileName}:`, err.message);
    }
  }
};

/**
 * POST /api/files/upload
 * Handle file upload, password hashing, and record creation with 6-digit File ID
 */
export const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please choose a file to upload.'
      });
    }

    const { password, expiryHours, customFileId } = req.body;

    if (!password || password.length < 6) {
      // Clean up uploaded file if validation fails
      await unlinkAsync(req.file.filename);
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters long.'
      });
    }

    // Determine 6-digit fileId (user custom or auto-generated)
    let fileId = '';
    const trimmedCustomId = customFileId ? String(customFileId).trim() : '';

    if (trimmedCustomId) {
      // Validate: exactly 6 alphanumeric / digit characters
      if (!/^[a-zA-Z0-9]{6}$/.test(trimmedCustomId)) {
        await unlinkAsync(req.file.filename);
        return res.status(400).json({
          success: false,
          message: 'Custom File ID must be exactly 6 digits or alphanumeric characters (e.g. 123456).'
        });
      }

      // Check for collision with non-expired file
      const existing = await File.findOne({ fileId: trimmedCustomId });
      if (existing) {
        const isExpired = existing.expiresAt && existing.expiresAt <= new Date();
        if (!isExpired) {
          await unlinkAsync(req.file.filename);
          return res.status(409).json({
            success: false,
            message: `The 6-digit File ID "${trimmedCustomId}" is already taken. Please enter a different 6-digit code.`
          });
        } else {
          // Remove expired file record to free up ID
          await File.deleteOne({ fileId: trimmedCustomId });
        }
      }
      fileId = trimmedCustomId;
    } else {
      // Auto-generate unique 6-digit code (pure numeric for easy sharing)
      for (let attempt = 0; attempt < 20; attempt++) {
        const candidate = generateNumericId(6);
        const existing = await File.findOne({ fileId: candidate });
        if (!existing || (existing.expiresAt && existing.expiresAt <= new Date())) {
          if (existing) await File.deleteOne({ fileId: candidate });
          fileId = candidate;
          break;
        }
      }
      if (!fileId) {
        fileId = generateId(6);
      }
    }

    // Determine expiration date
    let expiresAt;
    const hours = parseInt(expiryHours, 10);
    if (!isNaN(hours) && hours > 0) {
      expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    } else {
      expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // default 7 days
    }

    // Hash password with bcrypt (salt rounds 10)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create DB record
    const newFile = new File({
      fileId,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype || 'application/octet-stream',
      size: req.file.size,
      passwordHash,
      expiresAt
    });

    try {
      await newFile.save();
    } catch (dbErr) {
      // If DB save fails, delete file from disk immediately
      await unlinkAsync(req.file.filename);
      throw dbErr;
    }

    return res.status(201).json({
      success: true,
      message: 'File uploaded successfully!',
      data: {
        fileId: newFile.fileId,
        link: `/f/${newFile.fileId}`,
        originalName: newFile.originalName,
        size: newFile.size,
        mimeType: newFile.mimeType,
        expiresAt: newFile.expiresAt
      }
    });
  } catch (error) {
    if (req.file) {
      await unlinkAsync(req.file.filename);
    }
    next(error);
  }
};

/**
 * GET /api/files/:id/info
 * Retrieve non-sensitive metadata for a locked file
 */
export const getFileInfo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const file = await File.findOne({ fileId: id });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found.'
      });
    }

    // Check if expired
    if (file.expiresAt && file.expiresAt <= new Date()) {
      return res.status(404).json({
        success: false,
        message: 'This file has expired and is no longer available.'
      });
    }

    // Return only non-sensitive metadata
    return res.status(200).json({
      success: true,
      data: {
        fileId: file.fileId,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: file.size,
        createdAt: file.createdAt,
        expiresAt: file.expiresAt,
        isLocked: !!(file.lockUntil && file.lockUntil > new Date())
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/files/:id/verify
 * Verify password, handle lockout policy, return JWT token on success
 */
export const verifyPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to unlock this file.'
      });
    }

    const file = await File.findOne({ fileId: id });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found.'
      });
    }

    if (file.expiresAt && file.expiresAt <= new Date()) {
      return res.status(404).json({
        success: false,
        message: 'This file has expired.'
      });
    }

    // Check if file is currently in lockout state
    if (file.lockUntil && file.lockUntil > new Date()) {
      const minutesRemaining = Math.ceil((file.lockUntil - new Date()) / 60000);
      return res.status(423).json({
        success: false,
        message: `This file is temporarily locked due to too many failed attempts. Please try again in ${minutesRemaining} minute(s).`
      });
    }

    // Verify password with bcrypt
    const isMatch = await bcrypt.compare(password, file.passwordHash);

    if (!isMatch) {
      file.failedAttempts = (file.failedAttempts || 0) + 1;

      // Lock for 30 minutes after 10 failed attempts
      if (file.failedAttempts >= 10) {
        file.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
        await file.save();
        return res.status(423).json({
          success: false,
          message: 'Too many attempts. This file is temporarily locked for 30 minutes.'
        });
      }

      await file.save();
      return res.status(401).json({
        success: false,
        message: 'Incorrect password'
      });
    }

    // Successful authentication: Reset failed attempts & lock state
    file.failedAttempts = 0;
    file.lockUntil = null;
    await file.save();

    // Sign JWT token valid for 15 minutes
    const token = jwt.sign(
      { fileId: file.fileId },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.status(200).json({
      success: true,
      message: 'File unlocked successfully.',
      data: {
        token,
        file: {
          fileId: file.fileId,
          originalName: file.originalName,
          mimeType: file.mimeType,
          size: file.size,
          createdAt: file.createdAt,
          expiresAt: file.expiresAt
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/files/:id/stream
 * Stream file inline with full HTTP Range request support for seeking video/audio
 */
export const streamFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const file = await File.findOne({ fileId: id });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found.'
      });
    }

    const filePath = path.join(UPLOADS_DIR, file.storedName);

    try {
      await fs.promises.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'Physical file not found on server.'
      });
    }

    const stat = await fs.promises.stat(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    // Set standard inline viewing headers
    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName)}"`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'no-cache, private');
    res.removeHeader('X-Frame-Options');

    if (range) {
      // Range header format: "bytes=start-end"
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize || start > end) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        return res.status(416).send('Requested range not satisfiable');
      }

      const chunkSize = end - start + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', chunkSize);
      fileStream.pipe(res);
    } else {
      res.status(200);
      res.setHeader('Content-Length', fileSize);
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/files/:id/download
 * Download file as attachment with original filename, increment download counter
 */
export const downloadFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const file = await File.findOne({ fileId: id });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found.'
      });
    }

    const filePath = path.join(UPLOADS_DIR, file.storedName);

    try {
      await fs.promises.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'Physical file not found on server.'
      });
    }

    // Increment download count
    file.downloadCount = (file.downloadCount || 0) + 1;
    await file.save();

    // Send file download with sanitized original filename
    return res.download(filePath, file.originalName, (err) => {
      if (err && !res.headersSent) {
        next(err);
      }
    });
  } catch (error) {
    next(error);
  }
};

export default {
  uploadFile,
  getFileInfo,
  verifyPassword,
  streamFile,
  downloadFile
};
