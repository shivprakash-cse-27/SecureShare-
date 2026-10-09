import mongoose from 'mongoose';
import { generateId, generateNumericId } from '../utils/generateId.js';

const fileSchema = new mongoose.Schema(
  {
    fileId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => generateNumericId(6)
    },
    originalName: {
      type: String,
      required: true,
      trim: true
    },
    storedName: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    },
    storageType: {
      type: String,
      enum: ['local', 'cloudinary'],
      default: 'local'
    },
    cloudinaryUrl: {
      type: String,
      default: ''
    },
    cloudinaryPublicId: {
      type: String,
      default: ''
    },
    resourceType: {
      type: String,
      default: 'auto'
    },
    passwordHash: {
      type: String,
      default: ''
    },
    downloadCount: {
      type: Number,
      default: 0
    },
    failedAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: {
      type: Date,
      default: null
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }
  },
  {
    timestamps: true
  }
);

// TTL index to automatically remove expired documents from MongoDB
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const MongooseFileModel = mongoose.model('File', fileSchema);

// In-Memory Fallback Store (active when MongoDB server is not running locally)
const memoryStore = new Map();

class FileDocument {
  constructor(data) {
    this._id = data._id || generateId(24);
    this.fileId = data.fileId || generateNumericId(6);
    this.originalName = data.originalName;
    this.storedName = data.storedName;
    this.mimeType = data.mimeType;
    this.size = data.size;
    this.storageType = data.storageType || 'local';
    this.cloudinaryUrl = data.cloudinaryUrl || '';
    this.cloudinaryPublicId = data.cloudinaryPublicId || '';
    this.resourceType = data.resourceType || 'auto';
    this.passwordHash = data.passwordHash || '';
    this.downloadCount = data.downloadCount || 0;
    this.failedAttempts = data.failedAttempts || 0;
    this.lockUntil = data.lockUntil || null;
    this.expiresAt = data.expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  async save() {
    this.updatedAt = new Date();
    memoryStore.set(this.fileId, this);
    return this;
  }
}

/**
 * Hybrid File Repository:
 * Uses real Mongoose when MongoDB is connected.
 * Seamlessly falls back to resilient In-Memory store if MongoDB is offline.
 */
export const File = {
  // Constructor for new File(data)
  new: function (data) {
    if (mongoose.connection.readyState === 1) {
      return new MongooseFileModel(data);
    }
    return new FileDocument(data);
  },

  async findOne(query) {
    if (mongoose.connection.readyState === 1) {
      return await MongooseFileModel.findOne(query);
    }
    if (query.fileId) {
      return memoryStore.get(query.fileId) || null;
    }
    for (const doc of memoryStore.values()) {
      let match = true;
      for (const [k, v] of Object.entries(query)) {
        if (doc[k] !== v) {
          match = false;
          break;
        }
      }
      if (match) return doc;
    }
    return null;
  },

  async find(query = {}, projection = null) {
    if (mongoose.connection.readyState === 1) {
      return await MongooseFileModel.find(query, projection);
    }
    const results = [];
    const now = new Date();
    for (const doc of memoryStore.values()) {
      if (query.expiresAt && query.expiresAt.$lte && doc.expiresAt > query.expiresAt.$lte) {
        continue;
      }
      results.push(doc);
    }
    return results;
  },

  async deleteOne(query) {
    if (mongoose.connection.readyState === 1) {
      return await MongooseFileModel.deleteOne(query);
    }
    if (query._id) {
      for (const [id, doc] of memoryStore.entries()) {
        if (doc._id === query._id) {
          memoryStore.delete(id);
          return { deletedCount: 1 };
        }
      }
    }
    if (query.fileId) {
      memoryStore.delete(query.fileId);
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
  }
};

// Allow `new File(...)` syntax:
const FileConstructor = function (data) {
  return File.new(data);
};
Object.assign(FileConstructor, File);

export default FileConstructor;
