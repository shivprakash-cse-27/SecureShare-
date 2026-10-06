import rateLimit from 'express-rate-limit';

/**
 * Upload rate limiter: 20 uploads per hour per IP
 */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Upload rate limit exceeded. You can upload up to 20 files per hour.'
  }
});

/**
 * Password verification rate limiter: 5 attempts per 15 minutes per IP + fileId
 */
export const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Combine client IP and target file ID for granular rate limiting
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const fileId = req.params.id || '';
    return `${ip}_${fileId}`;
  },
  message: {
    success: false,
    message: 'Too many attempts. Please try again later.'
  }
});

export default { uploadLimiter, verifyLimiter };
