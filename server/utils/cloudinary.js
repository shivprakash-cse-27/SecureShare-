import { v2 as cloudinary } from 'cloudinary';
import path from 'path';

/**
 * Checks if Cloudinary credentials are fully configured in the environment
 */
export const isCloudinaryConfigured = () => {
  if (process.env.CLOUDINARY_URL) {
    return true;
  }
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
};

/**
 * Initialize Cloudinary configuration
 */
export const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    return false;
  }

  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({ secure: true });
  } else {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true
    });
  }
  return true;
};

/**
 * Upload a local file to Cloudinary with smart resource type handling
 * Supports images, audio/video, documents, PDFs, and binary archives
 *
 * @param {string} filePath - Absolute path to local file on disk
 * @param {Object} options - Metadata options
 * @param {string} options.originalName - User's original uploaded filename
 * @param {string} options.mimeType - MIME type of the file
 * @param {string} [options.folder='secureshare'] - Cloudinary folder prefix
 * @returns {Promise<{secureUrl: string, publicId: string, resourceType: string, bytes: number}>}
 */
export const uploadToCloudinary = async (filePath, options = {}) => {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Please supply Cloudinary credentials.');
  }

  configureCloudinary();

  const {
    originalName = 'file',
    mimeType = 'application/octet-stream',
    folder = 'secureshare'
  } = options;

  // Cloudinary uses three resource types:
  // 1. 'image': photos, vectors, graphics
  // 2. 'video': video and audio files
  // 3. 'raw': documents, PDFs, zips, archives, code, spreadsheets
  let resourceType = 'raw';
  if (mimeType.startsWith('image/')) {
    resourceType = 'image';
  } else if (mimeType.startsWith('video/') || mimeType.startsWith('audio/')) {
    resourceType = 'video';
  }

  // Cloudinary public ID generation:
  // For 'raw' files, appending extension to publicId ensures Cloudinary retains the extension on download
  const parsed = path.parse(originalName);
  const sanitizedName = parsed.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || 'file';
  const timestamp = Date.now();
  const publicId = resourceType === 'raw'
    ? `${timestamp}_${sanitizedName}${parsed.ext}`
    : `${timestamp}_${sanitizedName}`;

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: resourceType,
      public_id: publicId,
      use_filename: false,
      unique_filename: false,
      overwrite: true
    });

    return {
      secureUrl: result.secure_url || result.url,
      publicId: result.public_id,
      resourceType: result.resource_type || resourceType,
      format: result.format,
      bytes: result.bytes || 0
    };
  } catch (err) {
    const message = err.error?.message || err.message || 'Unknown Cloudinary error';
    const error = new Error(message);
    error.error = err.error || err;
    error.http_code = err.http_code;
    throw error;
  }
};

/**
 * Delete a file from Cloudinary by its public ID and resource type
 *
 * @param {string} publicId - Cloudinary public ID
 * @param {string} [resourceType='raw'] - Cloudinary resource type ('image', 'video', 'raw')
 */
export const deleteFromCloudinary = async (publicId, resourceType = 'raw') => {
  if (!publicId || !isCloudinaryConfigured()) return null;

  try {
    configureCloudinary();
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType || 'raw'
    });
    return result;
  } catch (err) {
    console.error(`[Cloudinary] Failed to delete file with ID "${publicId}":`, err.message);
    return null;
  }
};

export default {
  isCloudinaryConfigured,
  configureCloudinary,
  uploadToCloudinary,
  deleteFromCloudinary
};
