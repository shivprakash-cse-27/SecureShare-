import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';
import File from '../models/File.js';
import { deleteFromCloudinary } from './cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

/**
 * Scan uploads directory and delete:
 * 1. Files whose DB records have expired (locally and on Cloudinary).
 * 2. Orphaned physical files on disk that have no DB record.
 */
export const runCleanup = async () => {
  try {
    const now = new Date();

    // 1. Delete files that have expired according to the database
    const expiredFiles = await File.find({ expiresAt: { $lte: now } });
    for (const file of expiredFiles) {
      if (file.storageType === 'cloudinary' && file.cloudinaryPublicId) {
        try {
          await deleteFromCloudinary(file.cloudinaryPublicId, file.resourceType);
          console.log(`[Cleanup] Deleted expired Cloudinary file: ${file.cloudinaryPublicId}`);
        } catch (err) {
          console.error(`[Cleanup] Error removing Cloudinary file ${file.cloudinaryPublicId}:`, err.message);
        }
      } else if (file.storedName) {
        const filePath = path.join(UPLOADS_DIR, file.storedName);
        try {
          await fs.unlink(filePath);
        } catch (err) {
          if (err.code !== 'ENOENT') {
            console.error(`[Cleanup] Error removing expired file ${file.storedName}:`, err.message);
          }
        }
      }
      await File.deleteOne({ _id: file._id });
    }

    // 2. Scan physical files in uploads/ and find orphaned files
    const diskFiles = await fs.readdir(UPLOADS_DIR);
    const activeStoredNames = new Set(
      (await File.find({}, 'storedName')).map((f) => f.storedName)
    );

    for (const diskFile of diskFiles) {
      if (diskFile === '.gitkeep') continue;

      if (!activeStoredNames.has(diskFile)) {
        const orphanPath = path.join(UPLOADS_DIR, diskFile);
        try {
          await fs.unlink(orphanPath);
          console.log(`[Cleanup] Deleted orphaned file from disk: ${diskFile}`);
        } catch (err) {
          console.error(`[Cleanup] Error deleting orphaned file ${diskFile}:`, err.message);
        }
      }
    }

    if (expiredFiles.length > 0) {
      console.log(`[Cleanup] Successfully cleaned up ${expiredFiles.length} expired file(s).`);
    }
  } catch (error) {
    console.error('[Cleanup] Error during scheduled cleanup execution:', error.message);
  }
};

/**
 * Initialize hourly cron job: runs at minute 0 of every hour ('0 * * * *')
 */
export const startCleanupCron = () => {
  cron.schedule('0 * * * *', async () => {
    console.log('[Cleanup Cron] Running hourly cleanup job...');
    await runCleanup();
  });
  console.log('[Cleanup Cron] Hourly file cleanup scheduler initialized.');
};

export default { runCleanup, startCleanupCron };
