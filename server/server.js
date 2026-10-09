import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import fileRoutes from './routes/fileRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { startCleanupCron } from './utils/cleanup.js';
import { configureCloudinary, isCloudinaryConfigured } from './utils/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables (supports server directory and project root)
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config();

// Fail immediately if critical security environment variables are missing
if (!process.env.JWT_SECRET) {
  console.error('[CRITICAL] Missing JWT_SECRET environment variable. Server cannot start.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/secureshare';

// Ensure uploads directory exists on server initialization
const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// 1. Security Headers via Helmet
// Relax frameguard and resource policies so the frontend client can embed streamed documents and PDFs
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
    frameguard: false, // Allows browser iframes to view inline files
    contentSecurityPolicy: false // Prevents frame-ancestors blocking
  })
);

// 2. CORS configuration allowing local dev and Vercel production frontend
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, or same-origin)
      if (!origin) return callback(null, true);
      if (
        origin === CLIENT_URL ||
        origin === 'https://secure-share-shiv.vercel.app' ||
        origin.endsWith('.vercel.app') ||
        origin.startsWith('http://localhost:')
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy does not allow access from origin ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Range']
  })
);

// 3. Body parsers with payload limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 4. API Routes
app.use('/api/files', fileRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SecureShare API is healthy and operational.',
    dbStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
    timestamp: new Date().toISOString()
  });
});

// 5. 404 handler for undefined API routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// 6. Centralized Error Handling Middleware
app.use(errorHandler);

// Connect to MongoDB and start HTTP server
const startServer = async () => {
  try {
    // Check and initialize Cloudinary
    if (isCloudinaryConfigured()) {
      configureCloudinary();
      console.log('[Storage] Cloudinary cloud storage configured and active.');
    } else {
      console.log('[Storage] Cloudinary credentials not configured. Using local disk storage.');
    }

    console.log(`[Database] Attempting connection to MongoDB...`);
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('[Database] Successfully connected to MongoDB.');

    // Initialize hourly cleanup cron
    startCleanupCron();

    app.listen(PORT, () => {
      console.log(`[SecureShare Server] Running on http://localhost:${PORT}`);
      console.log(`[SecureShare Server] Allowed Client URL: ${CLIENT_URL}`);
    });
  } catch (error) {
    console.error('[Database] Failed to connect to MongoDB:', error.message);
    console.warn('[Notice] The server will still start to allow health checking and client mocking.');
    // Start server even if MongoDB is not locally running so the developer can inspect APIs or configure Atlas
    app.listen(PORT, () => {
      console.log(`[SecureShare Server] Running on http://localhost:${PORT} (Database pending connection)`);
    });
  }
};

startServer();

export default app;
