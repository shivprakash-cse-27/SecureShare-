import jwt from 'jsonwebtoken';

/**
 * Middleware to verify file access JWT token.
 * Accepts token from Authorization header ('Bearer <token>') or query param '?token=<token>'.
 * Validates that token is not expired and specifically grants access to req.params.id.
 */
export const verifyToken = (req, res, next) => {
  let token = null;

  // 1. Check Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  // 2. Check query parameter fallback (critical for <img>, <video>, <iframe>, and direct downloads)
  if (!token && req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required. Please unlock the file with the password first.'
    });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    console.error('[FATAL] JWT_SECRET is not configured in environment variables.');
    return res.status(500).json({
      success: false,
      message: 'Internal server security configuration error.'
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);

    // Verify token binds specifically to requested fileId
    const requestedFileId = req.params.id;
    if (decoded.fileId !== requestedFileId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This token is not authorized for the requested file.'
      });
    }

    req.fileAccess = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired, enter password again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid or forged authentication token.'
    });
  }
};

export default verifyToken;
