/**
 * Middleware to verify file access.
 * Password removed: Direct access is granted via 6-Digit File ID or Share Link.
 */
export const verifyToken = (req, res, next) => {
  // Direct access via 6-Digit File ID / Share Link - no password needed
  next();
};

export default verifyToken;
