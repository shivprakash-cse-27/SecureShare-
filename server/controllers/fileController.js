import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import File from '../models/File.js';
import { generateId, generateNumericId } from '../utils/generateId.js';
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary
} from '../utils/cloudinary.js';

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
 * Helper to stream or proxy content from a remote Cloudinary URL
 */
const proxyCloudinaryStream = (remoteUrl, options = {}, clientRes, next) => {
  try {
    const parsedUrl = new URL(remoteUrl);
    const clientModule = parsedUrl.protocol === 'https:' ? https : http;

    const reqHeaders = {};
    if (options.range) {
      reqHeaders['Range'] = options.range;
    }

    const proxyReq = clientModule.get(remoteUrl, { headers: reqHeaders }, (proxyRes) => {
      // Follow standard redirects (301, 302, 307)
      if (proxyRes.statusCode >= 300 && proxyRes.statusCode < 400 && proxyRes.headers.location) {
        return proxyCloudinaryStream(proxyRes.headers.location, options, clientRes, next);
      }

      clientRes.status(proxyRes.statusCode);

      const passThroughHeaders = [
        'content-type',
        'content-length',
        'content-range',
        'accept-ranges',
        'last-modified',
        'etag'
      ];

      passThroughHeaders.forEach((headerName) => {
        if (proxyRes.headers[headerName]) {
          clientRes.setHeader(headerName, proxyRes.headers[headerName]);
        }
      });

      // Override or set key presentation headers
      if (options.mimeType) {
        clientRes.setHeader('Content-Type', options.mimeType);
      }
      if (options.disposition) {
        clientRes.setHeader('Content-Disposition', options.disposition);
      }
      clientRes.setHeader('Cache-Control', 'no-cache, private');
      clientRes.removeHeader('X-Frame-Options');

      proxyRes.pipe(clientRes);
    });

    proxyReq.on('error', (err) => {
      console.error('[Cloudinary Proxy Error]:', err.message);
      if (!clientRes.headersSent) {
        clientRes.status(502).json({
          success: false,
          message: 'Unable to stream file from cloud storage.'
        });
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/files/upload
 * Handle file upload, cloud storage / disk storage, and record creation with 6-digit File ID
 */
export const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please choose a file to upload.'
      });
    }

    const { expiryHours, customFileId } = req.body;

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
            message: `6-Digit ID "${trimmedCustomId}" already assigned. Please choose or generate another code.`
          });
        } else {
          // Remove expired file record and asset to free up ID
          if (existing.storageType === 'cloudinary' && existing.cloudinaryPublicId) {
            await deleteFromCloudinary(existing.cloudinaryPublicId, existing.resourceType);
          } else if (existing.storedName) {
            await unlinkAsync(existing.storedName);
          }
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
          if (existing) {
            if (existing.storageType === 'cloudinary' && existing.cloudinaryPublicId) {
              await deleteFromCloudinary(existing.cloudinaryPublicId, existing.resourceType);
            } else if (existing.storedName) {
              await unlinkAsync(existing.storedName);
            }
            await File.deleteOne({ fileId: candidate });
          }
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

    // Direct access - no password needed
    const passwordHash = '';

    // Handle Cloudinary Upload vs Local Disk Storage
    let storageType = 'local';
    let cloudinaryUrl = '';
    let cloudinaryPublicId = '';
    let resourceType = 'auto';
    let storageNotice = null;

    if (isCloudinaryConfigured()) {
      try {
        const cloudUpload = await uploadToCloudinary(req.file.path, {
          originalName: req.file.originalname,
          mimeType: req.file.mimetype
        });

        storageType = 'cloudinary';
        cloudinaryUrl = cloudUpload.secureUrl;
        cloudinaryPublicId = cloudUpload.publicId;
        resourceType = cloudUpload.resourceType;

        // File successfully saved to Cloudinary; purge local temporary file
        await unlinkAsync(req.file.filename);
      } catch (cloudErr) {
        const detail = cloudErr.error?.message || cloudErr.message || 'Cloud upload error';
        console.warn(`[Cloudinary Warning] Cloud storage upload failed (${detail}). Falling back to local storage.`);
        storageType = 'local';
        cloudinaryUrl = '';
        cloudinaryPublicId = '';
        resourceType = 'auto';
        storageNotice = `Cloud storage returned: ${detail}. File saved safely to local storage.`;
      }
    }

    // Create DB record
    const newFile = new File({
      fileId,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype || 'application/octet-stream',
      size: req.file.size,
      storageType,
      cloudinaryUrl,
      cloudinaryPublicId,
      resourceType,
      passwordHash,
      expiresAt
    });

    try {
      await newFile.save();
    } catch (dbErr) {
      // If DB save fails, clean up stored asset
      if (storageType === 'cloudinary' && cloudinaryPublicId) {
        await deleteFromCloudinary(cloudinaryPublicId, resourceType);
      } else {
        await unlinkAsync(req.file.filename);
      }
      if (dbErr.code === 11000 || (dbErr.name === 'MongoServerError' && dbErr.code === 11000)) {
        return res.status(409).json({
          success: false,
          message: `6-Digit ID "${fileId}" already assigned. Please choose or generate another code.`
        });
      }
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
        expiresAt: newFile.expiresAt,
        storageType: newFile.storageType,
        cloudinaryUrl: newFile.cloudinaryUrl || null,
        storageNotice: storageNotice || undefined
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
 * Retrieve non-sensitive metadata for a file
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
        isLocked: !!(file.lockUntil && file.lockUntil > new Date()),
        storageType: file.storageType || 'local',
        cloudinaryUrl: file.cloudinaryUrl || null
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/files/:id/verify
 * Direct access verification, returns JWT token on success
 */
export const verifyPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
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

    // Direct access granted: Password not needed
    const token = jwt.sign(
      { fileId: file.fileId },
      process.env.JWT_SECRET || 'fallback_secureshare_secret',
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Direct access granted.',
      data: {
        token,
        file: {
          fileId: file.fileId,
          originalName: file.originalName,
          mimeType: file.mimeType,
          size: file.size,
          createdAt: file.createdAt,
          expiresAt: file.expiresAt,
          storageType: file.storageType || 'local',
          cloudinaryUrl: file.cloudinaryUrl || null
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

    // If file is stored on Cloudinary, proxy the stream
    if (file.storageType === 'cloudinary' && file.cloudinaryUrl) {
      return proxyCloudinaryStream(
        file.cloudinaryUrl,
        {
          range: req.headers.range,
          mimeType: file.mimeType || 'application/octet-stream',
          disposition: `inline; filename="${encodeURIComponent(file.originalName)}"`
        },
        res,
        next
      );
    }

    // Otherwise stream from local uploads disk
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

    // Increment download count
    file.downloadCount = (file.downloadCount || 0) + 1;
    await file.save();

    // If file is stored on Cloudinary, proxy the download
    if (file.storageType === 'cloudinary' && file.cloudinaryUrl) {
      return proxyCloudinaryStream(
        file.cloudinaryUrl,
        {
          mimeType: file.mimeType || 'application/octet-stream',
          disposition: `attachment; filename="${encodeURIComponent(file.originalName)}"`
        },
        res,
        next
      );
    }

    // Otherwise stream download from local uploads directory
    const filePath = path.join(UPLOADS_DIR, file.storedName);

    try {
      await fs.promises.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'Physical file not found on server.'
      });
    }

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

/**
 * GET /api/files/:id/check
 * Check if a 6-digit fileId is available or already assigned
 */
export const checkFileIdAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const trimmedId = id ? String(id).trim() : '';

    if (!trimmedId || trimmedId.length !== 6) {
      return res.status(400).json({
        success: false,
        available: false,
        message: 'File ID must be exactly 6 characters.'
      });
    }

    const existing = await File.findOne({ fileId: trimmedId });
    if (existing && (!existing.expiresAt || existing.expiresAt > new Date())) {
      return res.status(200).json({
        success: true,
        available: false,
        message: '6-Digit ID already assigned.'
      });
    }

    return res.status(200).json({
      success: true,
      available: true,
      message: '6-Digit ID is available.'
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
  downloadFile,
  checkFileIdAvailability
};
