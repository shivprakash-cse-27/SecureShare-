import multer from 'multer';

/**
 * Centralized application error handling middleware.
 * Ensures consistent JSON response structure and prevents stack trace leakage in production.
 */
export const errorHandler = (err, req, res, next) => {
  // Handle Multer specific errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = process.env.MAX_FILE_SIZE_MB || '50';
      return res.status(400).json({
        success: false,
        message: `File is too large. Maximum allowed size is ${maxMb} MB.`
      });
    }
    return res.status(400).json({
      success: false,
      message: `File upload error: ${err.message}`
    });
  }

  // Handle Mongo duplicate key error (collision)
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: '6-Digit ID already assigned. Please choose or generate another code.'
    });
  }

  // Handle custom status codes attached to errors
  const statusCode = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);
  const message = err.message || 'An unexpected internal server error occurred.';

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    console.error(`[Error Handler] ${req.method} ${req.url} ->`, err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(isProduction ? {} : { stack: err.stack })
  });
};

export default errorHandler;
