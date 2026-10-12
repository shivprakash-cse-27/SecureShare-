import express from 'express';
import { body, param, validationResult } from 'express-validator';
import { upload } from '../middleware/upload.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { uploadLimiter, verifyLimiter } from '../middleware/rateLimiters.js';
import {
  uploadFile,
  getFileInfo,
  verifyPassword,
  streamFile,
  downloadFile,
  checkFileIdAvailability
} from '../controllers/fileController.js';

const router = express.Router();

/**
 * Validation result middleware helper
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array()
    });
  }
  next();
};

/**
 * Route: POST /api/files/upload
 * Multer parses multipart file, uploadLimiter checks rate limits
 */
router.post(
  '/upload',
  uploadLimiter,
  upload.single('file'),
  [
    body('expiryHours')
      .optional()
      .isInt({ min: 1, max: 720 })
      .withMessage('Expiry hours must be a positive integer between 1 and 720.'),
    body('customFileId')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ min: 6, max: 6 })
      .withMessage('Custom File ID must be exactly 6 characters or digits.')
      .isAlphanumeric()
      .withMessage('Custom File ID must contain only letters and digits.')
  ],
  validate,
  uploadFile
);

/**
 * Route: GET /api/files/:id/check
 * Check if a 6-digit fileId is available or already assigned
 */
router.get(
  '/:id/check',
  [param('id').isAlphanumeric().withMessage('Invalid file identifier format.')],
  validate,
  checkFileIdAvailability
);

/**
 * Route: GET /api/files/:id/info
 * Retrieve public metadata (originalName, mimeType, size, createdAt)
 */
router.get(
  '/:id/info',
  [param('id').isAlphanumeric().withMessage('Invalid file identifier format.')],
  validate,
  getFileInfo
);

/**
 * Route: POST /api/files/:id/verify
 * Verify password, rate-limited to 5 attempts per 15 minutes per IP + fileId
 */
router.post(
  '/:id/verify',
  verifyLimiter,
  [
    param('id').isAlphanumeric().withMessage('Invalid file identifier format.'),
    body('password').notEmpty().withMessage('Password is required.')
  ],
  validate,
  verifyPassword
);

/**
 * Route: GET /api/files/:id/stream
 * Stream file inline (supports video/audio Range headers and PDF/Images)
 * Requires valid JWT token in Authorization header or ?token=
 */
router.get(
  '/:id/stream',
  [param('id').isAlphanumeric().withMessage('Invalid file identifier format.')],
  validate,
  verifyToken,
  streamFile
);

/**
 * Route: GET /api/files/:id/download
 * Download file attachment with original filename
 * Requires valid JWT token in Authorization header or ?token=
 */
router.get(
  '/:id/download',
  [param('id').isAlphanumeric().withMessage('Invalid file identifier format.')],
  validate,
  verifyToken,
  downloadFile
);

export default router;
