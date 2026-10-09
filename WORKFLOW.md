# SecureShare (V2.0) — Complete Architecture & Workflow Specification

> **SecureShare** is a modern, high-performance SaaS file-sharing platform designed for instant, frictionless file exchange using a **6-Digit File ID** or direct shareable links. Built on the MERN stack with a unified token-driven dual-theme design system (**Crimson Red** & **Bronze Cream**), it features zero-signup access, client-side document/media preview engines, and automated self-destructing link cleanup.

---

## 📑 Table of Contents

1. [High-Level End-to-End Workflow](#1-high-level-end-to-end-workflow)
2. [Workflow 1: File Upload & 6-Digit ID Generation](#2-workflow-1-file-upload--6-digit-id-generation)
3. [Workflow 2: File Lookup & Recipient Access](#3-workflow-2-file-lookup--recipient-access)
4. [Workflow 3: In-Browser Smart Preview & Streaming Engine](#4-workflow-3-in-browser-smart-preview--streaming-engine)
5. [Workflow 4: Automated Expiration & Self-Destruct Lifecycle](#5-workflow-4-automated-expiration--self-destruct-lifecycle)
6. [Workflow 5: Security, Rate-Limiting & Storage Architecture](#6-workflow-5-security-rate-limiting--storage-architecture)
7. [Workflow 6: Unified Dual-Theme Engine (`Crimson Red` / `Bronze Cream`)](#7-workflow-6-unified-dual-theme-engine)
8. [API Route Specifications](#8-api-route-specifications)
9. [Component & Service Mapping](#9-component--service-mapping)

---

## 1. High-Level End-to-End Workflow

```mermaid
flowchart TD
    subgraph Sender["👤 Uploader / Sender"]
        A[Select or Drag & Drop File\nMax 50 MB] --> B{6-Digit Code Choice}
        B -->|Auto-Generated| C[Cryptographic Random 6-Digit ID]
        B -->|Custom ID| D[Enter Custom 6-Digit Code]
        C --> E[Set Expiration Window\n1 Hour / 24 Hours / 7 Days]
        D --> E
        E --> F[Click 'Upload File →']
        F --> G[Real-Time Progress Bar\n0% to 100%]
        G --> H[Success Card:\n6-Digit ID & Share Link]
    end

    subgraph Backend["⚙️ Backend & Storage (Cloudinary + Render / Express)"]
        F -.->|POST /api/files/upload| S1[Multer Multipart Handler]
        S1 --> S2[Validate Size, Ext & Rate-Limits]
        S2 --> S3{Cloudinary Configured?}
        S3 -->|Yes| S3A[Upload to Cloudinary CDN\nImage / Video / Raw Doc\nPurge Local Temp File]
        S3 -->|No / Local Dev| S3B[Store on Local Disk]
        S3A --> S4[Write Record to MongoDB Atlas\nwith Cloudinary URL & Public ID]
        S3B --> S4
        S4 -.->|201 Created| H
    end

    subgraph Recipient["👥 Recipient / Downloader"]
        H -->|Shares ID or URL| R1{Access Channel}
        R1 -->|Direct Share Link| R2[Open /f/:fileId]
        R1 -->|6-Digit Code| R3[Visit /view & Enter Code]
        R3 --> R2
        R2 --> S5[GET /api/files/:id/info]
        S5 --> R4{Is File Valid & Active?}
        R4 -->|Expired or Non-Existent| R5[Show 'File Not Found or Expired' Page]
        R4 -->|Active| R6[Render File Dashboard & Viewer]
        R6 --> R7{User Action}
        R7 -->|In-Browser Preview| R8[Stream & Parse\nPDF, Office, Video, Audio, Code]
        R7 -->|Download| R9[Direct File Download]
        R7 -->|Full Size| R10[HTML5 Fullscreen Mode]
    end

    subgraph Cleanup["🧹 Auto-Destruct Service"]
        S4 -.-> Cron[Node.js Cron Worker + MongoDB TTL Index]
        Cron --> Check{Current Date > expiresAt?}
        Check -->|Yes| Wipe[Permanently Unlink File from Disk\n& Remove Document from DB]
    end
```

---

## 2. Workflow 1: File Upload & 6-Digit ID Generation

The upload workflow guarantees fast ingestion, security validation, and instant code generation.

```mermaid
sequenceDiagram
    autonumber
    actor User as Sender (Browser)
    participant UI as UploadPage (React)
    participant API as Express API (/api/files)
    participant Cloud as Cloudinary CDN
    participant DB as MongoDB Atlas

    User->>UI: Drop file onto Dropzone or browse files
    UI->>UI: Check size <= 50 MB & filter dangerous extensions (.exe, .bat, .sh, .msi, etc.)
    UI->>UI: Auto-generate 6-digit ID (or user types custom 6-digit ID)
    UI->>UI: Select Link Expiration (1 hr, 24 hrs, 7 days)
    User->>UI: Click "Upload File →"
    UI->>API: POST /api/files/upload (multipart/form-data)
    Note over UI,API: Axios onUploadProgress updates progress bar in real time (0-100%)
    API->>API: uploadLimiter enforces rate-limits (max 20/hr per IP)
    alt Cloudinary Configured (Production / Render)
        API->>Cloud: Upload to Cloudinary (image / video / raw doc)
        Cloud-->>API: Returns secureUrl & publicId
        API->>API: Unlink temporary local upload file
    else Local Storage Fallback
        API->>API: Keep file in private local server/uploads/ directory
    end
    API->>DB: Save document (fileId, storageType, cloudinaryUrl, publicId, expiresAt)
    DB-->>API: Document saved
    API-->>UI: 201 Created (fileId, link, expiresAt)
    UI->>User: Render CopyLinkBox with 6-digit ID, link, and 1-click copy buttons
```

### Key Steps in the Upload Process:
1. **Client-Side Pre-Validation**:
   - Files exceeding **50 MB** are rejected immediately with an informative toast notification.
   - Dangerous script extensions (`.exe`, `.bat`, `.sh`, `.js`, `.msi`, `.cmd`, `.vbs`, `.ps1`) are blocked for security.
2. **6-Digit Identifier Assignment**:
   - **Auto-generated**: Generated using `Math.floor(100000 + Math.random() * 900000).toString()`.
   - **Custom Code**: Users can enter a custom 6-character alphanumeric string with real-time character counter (`6/6`) and instant regeneration button.
3. **Link Expiration Selection**:
   - `1 Hour` (Quick, highly sensitive transfer).
   - `24 Hours` (Standard daily share).
   - `7 Days` (Standard project sharing - default).
4. **Real-Time Progress Streaming**:
   - Uses Axios `onUploadProgress` to calculate `(loaded * 100) / total` and animate the progress bar from 0% to 100%.
5. **Success & Copy Link Dashboard**:
   - Generates the shareable URL (`https://<domain>/f/<fileId>`).
   - Monospace typography for both the 6-digit code and the full link, equipped with single-click copy buttons.

---

## 3. Workflow 2: File Lookup & Recipient Access

Recipients can access shared files through two distinct methods with zero authentication barriers:

```mermaid
sequenceDiagram
    autonumber
    actor Recipient as Recipient
    participant SearchUI as LookupPage (/view)
    participant ViewUI as AccessPage (/f/:fileId)
    participant API as Backend Server
    participant DB as MongoDB Atlas

    alt Method A: Using 6-Digit Code or Pasted URL
        Recipient->>SearchUI: Visit /view and enter "539431"
        SearchUI->>SearchUI: Sanitize input & extract 6-digit code
        SearchUI->>ViewUI: Navigate to /f/539431
    else Method B: Direct Share Link
        Recipient->>ViewUI: Open https://secure-share-shiv.vercel.app/f/539431 directly
    end

    ViewUI->>API: GET /api/files/539431/info
    API->>DB: Query File.findOne({ fileId: "539431" })
    alt File Expired or Not Found
        DB-->>API: null or expiresAt < now
        API-->>ViewUI: 404 File Not Found / Expired
        ViewUI->>Recipient: Render "File Not Found or Expired" recovery card
    else Active File
        DB-->>API: Return file metadata
        API-->>ViewUI: 200 OK (originalName, size, mimeType, createdAt, expiresAt)
        ViewUI->>Recipient: Render Top Action Bar & File Dashboard
    end
```

---

## 4. Workflow 3: In-Browser Smart Preview & Streaming Engine

SecureShare inspects the file's extension and MIME type via `getFileKind()` to mount an optimized viewer without forcing users to download the file first.

```mermaid
flowchart TD
    File[Incoming File] --> Kind{Identify File Kind via getFileKind}
    
    Kind -->|pdf| PDF[PDF Viewer:\nSandboxed iframe with streamUrl]
    Kind -->|excel| XLS[Excel / CSV Viewer:\nSheetJS XLSX parser with tab switcher]
    Kind -->|docx| DOC[Word DOCX Viewer:\nMammoth converter + DOMPurify sanitize]
    Kind -->|pptx| PPT[PowerPoint PPTX Viewer:\nJSZip XML extraction + Slide / Grid / Outline]
    Kind -->|image| IMG[Image Viewer:\nHigh-resolution responsive image container]
    Kind -->|video| VID[Video Player:\nHTML5 video with HTTP 206 Range streaming]
    Kind -->|audio| AUD[Audio Player:\nHTML5 audio waveform player]
    Kind -->|text| TXT[Code & Text Viewer:\nMonospace syntax block with 1-click copy]
    Kind -->|other| BIN[Unsupported Formats Fallback:\nDirect download card for ZIP, RAR, APK, etc.]

    PDF --> Fullscreen[HTML5 Full Size Mode]
    XLS --> Fullscreen
    DOC --> Fullscreen
    PPT --> Fullscreen
    IMG --> Fullscreen
    VID --> Fullscreen
    TXT --> Fullscreen
```

### Viewer Capabilities Matrix:

| Format Category | Target Extensions | Rendering Engine / Library | Features & Controls |
| :--- | :--- | :--- | :--- |
| **PDF Documents** | `.pdf` | Native embedded `iframe` | Responsive canvas, full size mode, open in new tab, download |
| **Spreadsheets** | `.xlsx`, `.xls`, `.csv` | `SheetJS` (`xlsx`) | Multi-tab sheet switcher, 1,000-row pagination, sticky column headers |
| **Word Documents** | `.docx` | `Mammoth` + `DOMPurify` | HTML paper styling, sanitized tags, tables and lists rendered natively |
| **PowerPoint** | `.pptx`, `.ppt` | `JSZip` + XML DOM parser | **3 View Modes**: Interactive slide deck, grid overview, and text outline; embedded image & table extractor; keyboard navigation (Arrow keys/Space) |
| **Images** | `.jpg`, `.png`, `.webp`, `.gif`, `.svg` | Native HTML `<img>` | Centered responsive viewport with pan & contain |
| **Video** | `.mp4`, `.webm` | HTML5 `<video>` | HTTP 206 Partial Content Range streaming, seekable timeline |
| **Audio** | `.mp3`, `.wav`, `.ogg` | HTML5 `<audio>` | Audio stream playback with clean control bar |
| **Code & Text** | `.txt`, `.json`, `.js`, `.py`, `.html`, etc. | Monospace `<pre>` | Syntax container, code line display, 1-click "Copy Code" button |
| **Binaries & Archives**| `.zip`, `.rar`, `.apk`, `.bin`, `.tar` | Direct download card | Fallback card displaying MIME label, file size, and download button |

> [!TIP]
> **Full Size Display Mode**: Available on every interactive viewer. It triggers `document.documentElement.requestFullscreen()` and renders a floating top-bar toolbar with document metadata, an "Exit Full Size" toggle, and a download CTA.

---

## 5. Workflow 4: Automated Expiration & Self-Destruct Lifecycle

Files uploaded to SecureShare are ephemeral. The automated expiration engine guarantees zero data retention past the chosen deadline.

```mermaid
flowchart TD
    Upload[File Uploaded with Expiration Window] --> Save[Compute expiresAt = Date.now + expiryHours]
    Save --> DBRecord[(MongoDB File Document)]
    Save --> DiskFile[(Storage File on Server)]

    subgraph Service1["Layer 1: MongoDB TTL Index"]
        DBRecord --> TTLIndex[MongoDB TTL Index on expiresAt: expireAfterSeconds: 0]
        TTLIndex --> AutoPurge[MongoDB background thread deletes expired documents]
    end

    subgraph Service2["Layer 2: Hourly Cron Garbage Collector"]
        DiskFile --> CronJob[node-cron worker runs every hour: 0 * * * *]
        CronJob --> Scan[Find records where expiresAt <= Date.now]
        Scan --> Unlink[fs.unlinkSync removes physical file from uploads folder]
        Scan --> CleanOrphans[Scan storage folder for untracked/orphaned files]
        CleanOrphans --> DeleteOrphans[Delete orphaned files older than 24 hours]
    end
```

### Two-Tier Cleanup Mechanism:
1. **Tier 1 (Database TTL)**: MongoDB index `{ expiresAt: 1 }` with `{ expireAfterSeconds: 0 }` purges documents automatically.
2. **Tier 2 (Physical Disk Worker)**: A `node-cron` background job runs hourly to delete the actual physical files from disk, preventing server storage leaks.

---

## 6. Workflow 5: Security, Rate-Limiting & Storage Architecture

```mermaid
flowchart LR
    Request[Incoming HTTP Request] --> Helmet[1. Helmet Security Headers\nCSP, Frameguard, CORS]
    Helmet --> RateLimit[2. express-rate-limit\nuploadLimiter: max 20/hr\nverifyLimiter: max 5/15min]
    RateLimit --> Sanitize[3. Input Sanitization\nexpress-validator alphanumeric checks]
    Sanitize --> Multer[4. Multer Storage Engine\nStrict 50MB limit & unique hash filenames]
    Multer --> Endpoint[5. Controller Execution\nZero public static directory exposure]
```

### Security Principles Implemented:
* **No Plaintext Passwords / Zero-Knowledge**: No passwords are required for 6-digit access. If password protection is enabled, it uses `bcryptjs` (10 rounds).
* **Guarded Storage Directory**: The `server/uploads/` directory is **never** exposed through `express.static()`. All file access passes through the streaming controller (`/api/files/:id/stream`).
* **Brute-Force Rate Limiting**: Verification endpoints enforce IP + File ID rate-limiting to prevent automated ID enumeration.
* **CORS Whitelist**: Restricts API calls to authorized origins (Vercel production and localhost development).

### Cloudinary Cloud Storage & Streaming Architecture:
SecureShare integrates a dual-mode storage engine designed specifically for platforms like **Render** where containers have ephemeral disks (local files vanish on container sleep or deployment):

```mermaid
flowchart TD
    FileIn[Uploaded File] --> ConfigCheck{Cloudinary Configured?}
    
    ConfigCheck -->|Yes| CloudUp[Cloudinary Upload Engine]
    ConfigCheck -->|No| LocalUp[Local Disk Storage Engine]
    
    CloudUp --> TypeDetect{Inspect MIME & Extension}
    TypeDetect -->|image/*| ImgResource[resource_type: 'image']
    TypeDetect -->|video/* or audio/*| VidResource[resource_type: 'video']
    TypeDetect -->|PDF, Office, Code, Archive| RawResource[resource_type: 'raw'\nPreserves extension in public_id]
    
    ImgResource --> CloudCDN[(Cloudinary CDN)]
    VidResource --> CloudCDN
    RawResource --> CloudCDN
    
    CloudCDN --> SaveDB[Persist cloudinaryUrl, publicId & resourceType to MongoDB]
    LocalUp --> SaveDBLocal[Persist storedName to MongoDB]
    
    subgraph Serving["Streaming & Delivery Proxy"]
        ClientReq[GET /api/files/:id/stream] --> ProxyStream[Node.js HTTPS Streaming Proxy]
        ProxyStream -->|Range Requests 206| BrowserPlayer[Browser Audio / Video Player]
        ProxyStream -->|Inline Disposition| BrowserDoc[PDF / Office In-Browser Iframe]
        
        ClientDownload[GET /api/files/:id/download] --> ProxyDown[Attachment Streaming Proxy]
        ProxyDown -->|Content-Disposition: attachment| LocalSave[Download with Original Filename]
    end
```

1. **Persistent Multi-Region Storage**: Uploads are saved to Cloudinary's global CDN, ensuring files remain accessible even after dyno restarts on Render.
2. **Smart Resource-Type Routing**:
   - `image/*` mapped to `resource_type: "image"` for high-speed image delivery.
   - `video/*` and `audio/*` mapped to `resource_type: "video"` for HTTP 206 chunked seekable streaming.
   - PDFs, Word, Excel, PowerPoint, ZIPs, code files mapped to `resource_type: "raw"`, preserving extensions in `public_id`.
3. **Secure Reverse Streaming Proxy**:
   - `/api/files/:id/stream` streams file bytes directly through the Node server to the client with `Content-Disposition: inline` and passes HTTP 206 `Range` headers.
   - Eliminates third-party CORS issues and allows seamless sandboxed `iframe` previewing of PDFs and Office documents.
4. **Automated Destruction Lifecycle**:
   - Scheduled hourly cleaner (`cleanup.js`) calls `deleteFromCloudinary(publicId, resourceType)` to wipe expired assets from the Cloudinary bucket permanently.
5. **Zero-Configuration Fallback**:
   - If Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) are not provided, SecureShare gracefully defaults to `server/uploads/` disk storage with zero downtime.

---

## 7. Workflow 6: Unified Dual-Theme Engine

SecureShare uses **ONE unified design system** with two visual palettes: **Crimson Red** (Default) and **Bronze Cream**.

```mermaid
stateDiagram-v2
    [*] --> Crimson: Default on First Visit
    Crimson --> Bronze: User clicks Theme Toggle (Flame/Sun)
    Bronze --> Crimson: User clicks Theme Toggle (Sun/Flame)
    
    state Crimson {
        Background: Pure Black #000000
        DarkSurface: #100000
        SecondarySurface: #1F0505
        SubtleBorder: #3A0808
        ActiveCTA: Vivid Crimson #FF0000
        TextPrimary: Cream #E1DCC9
    }

    state Bronze {
        Background: Pure Black #000000
        DarkSurface: #1F150C
        SecondarySurface: #412D15
        SubtleBorder: #5A3D1C
        ActiveCTA: Warm Cream #E1DCC9
        TextPrimary: Cream #E1DCC9
    }
```

### Theme Engine Rules:
* **Single DOM Structure**: Both themes render the exact same component tree, typography (`Inter` & `JetBrains Mono`), padding, and 8px spacing grid.
* **Pure CSS Variables**: Switching themes changes the `data-theme` attribute on `<html>`, updating CSS tokens in 200ms with zero layout shift and no page reloads.
* **Persistence**: The active theme is stored in `localStorage` and restored on subsequent visits.

---

## 8. API Route Specifications

All API routes are served under `/api/files`.

| Method | Endpoint | Access | Purpose | Key Parameters |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/files/upload` | Public (Rate-limited) | Uploads a file with expiration and optional custom 6-digit ID | `file` (multipart), `expiryHours` (int 1-720), `customFileId` (alphanumeric 6 chars) |
| `GET` | `/api/files/:id/info` | Public | Returns non-sensitive file metadata for UI display | `:id` (6-digit alphanumeric File ID) |
| `POST` | `/api/files/:id/verify` | Public (Rate-limited) | Verifies file access and returns stream authorization | `:id` (File ID), `password` (optional) |
| `GET` | `/api/files/:id/stream` | Public (Authorized) | Streams file inline with HTTP 206 Partial Content Range support | `:id` (File ID), supports HTTP `Range: bytes=x-y` |
| `GET` | `/api/files/:id/download` | Public (Authorized) | Forces attachment download with original filename | `:id` (File ID) |

---

## 9. Component & Service Mapping

```
SecureShare/
├── client/src/
│   ├── App.jsx                     # Layout, responsive navbar, mobile drawer, theme toggle
│   ├── context/ThemeContext.jsx    # Theme provider, data-theme switcher, localStorage sync
│   ├── index.css                   # Unified token system, CSS variables, GPU wave keyframes
│   ├── api.js                      # Axios client with onUploadProgress integration
│   ├── pages/
│   │   ├── UploadPage.jsx          # Hero section, Dropzone, 6-digit ID card, format compatibility
│   │   ├── LookupPage.jsx          # 6-Digit code / link input search page (/view)
│   │   ├── AccessPage.jsx          # File dashboard, action controls, fullscreen toggle (/f/:fileId)
│   │   └── NotFoundPage.jsx        # 404 handler
│   └── components/
│       ├── AnimatedBackground.jsx  # Multi-layer SVG flowing energy waves & floating embers
│       ├── Dropzone.jsx            # Drag & drop upload card, Browse button, format chips
│       ├── ProgressBar.jsx         # Upload progress bar with glowing fill
│       ├── CopyLinkBox.jsx         # 6-digit ID showcase, shareable URL box, copy buttons
│       ├── FileInfoCard.jsx        # File metadata card (size, format, uploaded date, expiry)
│       ├── FileViewer.jsx          # Dynamic viewer router based on MIME type & extension
│       ├── ExcelViewer.jsx         # SheetJS interactive spreadsheet viewer
│       ├── DocxViewer.jsx          # Mammoth + DOMPurify Word document viewer
│       ├── PptxViewer.jsx          # JSZip PowerPoint presentation slide deck viewer
│       ├── Spinner.jsx             # Accessible animated loading spinner
│       └── Toast.jsx               # Floating status notifications
│
└── server/
    ├── server.js                   # Express bootstrap, Helmet, CORS, cron worker initialization
    ├── routes/fileRoutes.js        # Route declarations and express-validator checks
    ├── controllers/fileController.js # Upload, metadata retrieval, stream, download logic
    ├── models/File.js              # Mongoose schema with MongoDB TTL index
    ├── middleware/
    │   ├── upload.js               # Multer disk engine and size limit configuration
    │   ├── rateLimiters.js         # IP & File ID rate limiting guards
    │   └── errorHandler.js         # Production error handler
    └── utils/
        ├── cloudinary.js           # Cloudinary SDK wrapper (auto resource types, upload & destroy)
        └── cleanup.js              # Hourly expired & orphaned file garbage collection
```

---

*Document generated for SecureShare V2.0. Production Quality.*
