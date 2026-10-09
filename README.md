# SecureShare — Enterprise-Grade Password-Protected File Sharing Platform

> **Share Files. Keep Them Safe.**  
> A modern, production-quality file sharing web application built with the MERN stack (MongoDB, Express, React, Node.js) and Tailwind CSS.

---

## 🌟 Key Features

- **Upload Any File**: Share any file type (documents, archives, videos, audio, images, presentations, spreadsheets, executables) up to 50 MB (configurable).
- **Zero-Knowledge Security Philosophy**:
  - Passwords are never stored in plain text (salted & hashed with `bcryptjs` using 10 rounds).
  - Physical file paths (`storedName`) and password hashes are never exposed in public APIs.
  - The private `uploads/` folder is strictly guarded and never exposed via `express.static`.
  - Stored files use randomized IDs to prevent directory traversal attacks.
- **Granular Link Expiration & Automated Garbage Collection**:
  - Configurable expiration (1 hour, 24 hours, or 7 days).
  - MongoDB TTL index automatically cleans up expired database records.
  - Background `node-cron` job runs every hour to remove expired and orphaned physical files from disk.
- **Brute-Force & Lockout Protection**:
  - Granular rate limiting on verification endpoints (max 5 attempts per 15 minutes per IP + file ID).
  - Upload rate limiting (max 20 uploads per hour per IP).
  - Automated file lockout for 30 minutes after 10 consecutive failed attempts (`HTTP 423 Locked`).
- **Interactive In-Browser Viewers**:
  - **PDF**: Embedded full-width responsive PDF viewer.
  - **Images**: Seamless centered responsive image viewport with high-res containment.
  - **Video**: Native HTML5 player with HTTP 206 Partial Content Range streaming (timeline seekable).
  - **Audio**: Native HTML5 player with polished card UI.
  - **Excel / CSV**: Interactive SheetJS table with sheet tabs, sticky headers, and 1000-row limit.
  - **Word (DOCX)**: Mammoth + DOMPurify sanitized white-paper document view.
  - **Plain Text / Code**: Monospace line viewer with copy button.
  - **Unsupported Preview (PPTX, ZIP, RAR, APK, etc.)**: Clean fallback card with direct secure download button.
  - **Universal Download**: Every uploaded file can be securely downloaded in its original filename.
- **Premium UI/UX & Responsive Mobile Behavior**:
  - Indigo/violet SaaS dashboard styling with soft shadows and `rounded-2xl` components.
  - Mobile-first architecture adapting cleanly across Mobile (`<640px`), Tablet (`768px–1023px`), and Desktop (`1024px+`).
  - Dark mode support synchronized with system preferences and persistent in `localStorage`.

---

## 📁 Project Structure

```
SecureShare/
├── package.json                   # Root scripts for client & server
├── README.md                      # Comprehensive documentation
├── client/                        # React Frontend (Vite + Tailwind CSS)
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── App.jsx                # Layout, header, dark mode toggle, routing
│       ├── main.jsx               # React entry point
│       ├── index.css              # Custom scrollbars and Tailwind layers
│       ├── api.js                 # Axios instance and API service calls
│       ├── pages/
│       │   ├── UploadPage.jsx     # Page 1: Drag-and-drop upload dashboard
│       │   ├── AccessPage.jsx     # Page 2: Locked password & Unlocked viewer
│       │   └── NotFoundPage.jsx   # 404 handler
│       ├── components/
│       │   ├── Dropzone.jsx       # Drag & drop area with type icons
│       │   ├── PasswordInput.jsx  # Password strength meter & confirm validation
│       │   ├── ProgressBar.jsx    # Real-time upload progress bar
│       │   ├── CopyLinkBox.jsx    # Link generator and copy clipboard
│       │   ├── FileInfoCard.jsx   # Locked file metadata presentation card
│       │   ├── FileViewer.jsx     # Dynamic viewer switcher
│       │   ├── ExcelViewer.jsx    # SheetJS spreadsheet viewer with tabs
│       │   ├── DocxViewer.jsx     # Mammoth Word document viewer
│       │   ├── Spinner.jsx        # Accessible loading spinner
│       │   └── Toast.jsx          # Notification toasts
│       └── utils/
│           ├── formatBytes.js     # Formats bytes (e.g., 14.2 MB)
│           └── getFileKind.js     # Resolves viewer kind and metadata
└── server/                        # Node.js + Express Backend
    ├── package.json
    ├── server.js                  # Express bootstrap, Helmet, CORS, Cron
    ├── .env.example
    ├── controllers/
    │   └── fileController.js      # Upload, info, verify, stream, download logic
    ├── models/
    │   └── File.js                # Mongoose schema with TTL index
    ├── routes/
    │   └── fileRoutes.js          # Express validator and route declarations
    ├── middleware/
    │   ├── upload.js              # Multer disk storage and file filters
    │   ├── verifyToken.js         # JWT verification (header or ?token=)
    │   ├── rateLimiters.js        # IP + fileId rate limiters
    │   └── errorHandler.js        # Centralized production-safe error handler
    ├── utils/
    │   ├── cloudinary.js          # Cloudinary SDK wrapper with smart resource typing
    │   ├── generateId.js          # Cryptographic 10-char alphanumeric nanoid
    │   └── cleanup.js             # Hourly orphaned & expired file cleaner
    └── uploads/                   # Private disk storage (never static)
```

---

## 🛠️ Environment Variables

### Server (`server/.env`)
| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Port on which the Express server listens |
| `NODE_ENV` | `development` | Environment mode (`development` or `production`) |
| `MONGO_URI` | `mongodb://localhost:27017/secureshare` | MongoDB connection URI |
| `JWT_SECRET` | *(required)* | Cryptographic key used to sign access tokens |
| `CLIENT_URL` | `http://localhost:5173` | Allowed origin for CORS headers |
| `MAX_FILE_SIZE_MB` | `50` | Maximum file upload size in Megabytes |
| `CLOUDINARY_CLOUD_NAME` | *(optional)* | Cloudinary Cloud Name (activates cloud file storage) |
| `CLOUDINARY_API_KEY` | *(optional)* | Cloudinary API Key |
| `CLOUDINARY_API_SECRET`| *(optional)* | Cloudinary API Secret |
| `CLOUDINARY_URL` | *(optional)* | Complete Cloudinary connection URI (`cloudinary://...`) |

> 💡 **Notice**: If Cloudinary credentials are not set, SecureShare safely falls back to local disk storage (`server/uploads/`). When deployed to Render or production, setting Cloudinary credentials ensures files persist permanently across server sleep/redeploy cycles.

### Client (`client/.env`)
| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL pointing to the backend API |

---

## 🚀 Running Locally

### Prerequisites
- Node.js (v18 or higher recommended)
- MongoDB instance (Local MongoDB or free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Clone & Install Dependencies

```bash
# Install root, server, and client dependencies
npm run install:all
```
*Or manually:*
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Files

Create `server/.env` based on `server/.env.example`:
```bash
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/secureshare
JWT_SECRET=super_secret_jwt_key_secureshare_2026
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=50
```

Create `client/.env` based on `client/.env.example`:
```bash
VITE_API_URL=http://localhost:5000/api
```

### 3. Start Development Servers

Open two terminal tabs:

**Terminal 1 — Backend Server:**
```bash
cd server
npm run dev
# Starts server on http://localhost:5000 with auto-reload
```

**Terminal 2 — Frontend Client:**
```bash
cd client
npm run dev
# Starts Vite dev server on http://localhost:5173
```

Visit **`http://localhost:5173`** in your browser.

---

## 📡 API Specification & cURL Examples

All routes reside under `/api/files`.

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/files/upload` | Public (Rate-limited) | Uploads a file with password and expiry hours |
| `GET` | `/api/files/:id/info` | Public | Returns non-sensitive file info (filename, size, type) |
| `POST` | `/api/files/:id/verify` | Public (Rate-limited) | Verifies password; returns 15-min JWT access token |
| `GET` | `/api/files/:id/stream` | Token Required | Inline file stream supporting HTTP Range 206 bytes |
| `GET` | `/api/files/:id/download`| Token Required | Downloads file attachment with original filename |
| `GET` | `/api/health` | Public | Server and database health check |

### Sample cURL Commands

#### 1. Upload File
```bash
curl -X POST http://localhost:5000/api/files/upload \
  -F "file=@./sample.pdf" \
  -F "password=SecretPassword123!" \
  -F "expiryHours=24"
```
*Response:*
```json
{
  "success": true,
  "message": "File uploaded successfully!",
  "data": {
    "fileId": "x9K2pLm4Q1",
    "link": "/f/x9K2pLm4Q1",
    "originalName": "sample.pdf",
    "size": 1048576,
    "mimeType": "application/pdf",
    "expiresAt": "2026-10-07T12:00:00.000Z"
  }
}
```

#### 2. Get File Info
```bash
curl -X GET http://localhost:5000/api/files/x9K2pLm4Q1/info
```

#### 3. Verify Password & Obtain Token
```bash
curl -X POST http://localhost:5000/api/files/x9K2pLm4Q1/verify \
  -H "Content-Type: application/json" \
  -d '{"password": "SecretPassword123!"}'
```

#### 4. Stream File (Inline with Range header)
```bash
curl -X GET "http://localhost:5000/api/files/x9K2pLm4Q1/stream?token=<YOUR_JWT_TOKEN>" \
  -H "Range: bytes=0-1024" \
  -o partial_output.pdf
```

#### 5. Download File Attachment
```bash
curl -X GET "http://localhost:5000/api/files/x9K2pLm4Q1/download?token=<YOUR_JWT_TOKEN>" \
  -OJ
```

---

## ☁️ Cloud Storage (Cloudinary Integrated)

SecureShare comes with **built-in Cloudinary cloud storage integration**. This solves the common issue on free host platforms like **Render**, where ephemeral container disks wipe uploaded files on server restart or redeploy.

### 🌟 Why Cloudinary?
1. **Persistent Global Storage**: Uploaded files (up to 50MB) are stored safely on Cloudinary's multi-region CDN.
2. **Auto Resource Classification**:
   - Images (`.png`, `.jpg`, `.webp`, `.svg`) are stored as `image`.
   - Media (`.mp4`, `.mp3`, `.wav`) are stored as `video` with chunked seekable streaming.
   - Documents (`.pdf`, `.docx`, `.xlsx`, `.pptx`, `.zip`, `.txt`) are stored as `raw` with preserved extensions.
3. **Transparent Proxy Streaming**:
   - The client accesses files via `/api/files/:id/stream` and `/api/files/:id/download`.
   - Node streams bytes directly with appropriate `Content-Disposition`, eliminating CORS hurdles and allowing inline iframe viewing for PDFs and Office files.
4. **Automated Deletion**: Expired files are automatically wiped from Cloudinary during the hourly cleanup cron.
5. **Zero-Friction Fallback**: If Cloudinary credentials are not configured, the app defaults to local disk storage seamlessly.

### 🔑 Setting Up Cloudinary in 3 Easy Steps:
1. Sign up for a free account at [Cloudinary.com](https://cloudinary.com/).
2. From the Cloudinary Dashboard, copy:
   - **Cloud Name**
   - **API Key**
   - **API Secret**
3. Add them to your `server/.env` (locally) or to your **Render Environment Variables** (production):
   ```env
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```
   *(Or provide `CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME`)*

Restart the server — the log will confirm:
```
[Storage] Cloudinary cloud storage configured and active.
```

---

## 🌐 Production Deployment Guide

### Database (MongoDB Atlas)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a Database User with read/write credentials.
3. Whitelist Network Access (`0.0.0.0/0` or your hosting provider's IPs).
4. Copy the connection string to `MONGO_URI`.

### Backend (Render / Railway / Fly.io)
1. Push repository to GitHub.
2. Link your repo to Render as a **Web Service**.
3. Set root directory to `server`.
4. Build command: `npm install`.
5. Start command: `npm start`.
6. Add environment variables (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, etc.).

### Frontend (Vercel / Netlify)
1. Link your repo to Vercel or Netlify.
2. Root directory: `client`.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Add environment variable `VITE_API_URL=https://your-server-domain.com/api`.
6. Set up rewrite rule for single page application routing (`/* -> /index.html`).

---

## 🔒 Security Best Practices Implemented

- **No Plaintext Passwords**: Salting and hashing via `bcryptjs`.
- **In-Memory JWT Tokens**: Front-end stores access tokens strictly in React state/memory; never persisted to `localStorage` to guard against XSS token harvesting.
- **Strict FileID Binding**: Token generated for File A cannot be replayed to access File B.
- **Granular Brute-Force Rate Limiting**: Limiters combine IP address and file ID to prevent password enumeration.
- **Header & File Path Sanitization**: Strips dangerous control characters and forces secure `Content-Disposition`.
- **Helmet Security Headers**: Protects against clickjacking, sniffing, and cross-site injection.
#   S e c u r e S h a r e -  
 #   S e c u r e S h a r e -  
 