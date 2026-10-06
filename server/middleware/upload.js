import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateId } from '../utils/generateId.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

// Blocked dangerous extensions
const BLOCKED_EXTENSIONS = new Set(['.exe', '.bat', '.sh', '.js', '.msi', '.cmd', '.vbs', '.ps1']);

// Configure disk storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    // Sanitize extension: only alphanumeric and dot
    const safeExt = rawExt.replace(/[^a-zA-Z0-9.]/g, '');
    const randomPrefix = generateId(16);
    const storedName = `${Date.now()}-${randomPrefix}${safeExt}`;
    cb(null, storedName);
  }
});

// File filter: reject blocked extensions
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (BLOCKED_EXTENSIONS.has(ext)) {
    const error = new Error(`Executable and script files (${ext}) are strictly blocked for security.`);
    error.statusCode = 400;
    return cb(error, false);
  }
  cb(null, true);
};

// Size limit in bytes (configurable via env, default 50MB)
const maxFileSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10);
const limits = {
  fileSize: maxFileSizeMB * 1024 * 1024
};

export const upload = multer({
  storage,
  fileFilter,
  limits
});

export default upload;
