import React, { useState } from 'react';
import {
  Shield,
  Clock,
  ArrowRight,
  Hash,
  RefreshCw,
  Link2,
  Copy,
  Check,
  UserCheck,
  FileText,
  Zap,
  Eye,
  Archive,
  Presentation,
  FileSpreadsheet,
  Image as ImageIcon,
  Video
} from 'lucide-react';

import Dropzone from '../components/Dropzone';
import ProgressBar from '../components/ProgressBar';
import CopyLinkBox from '../components/CopyLinkBox';
import Toast from '../components/Toast';
import { uploadFileApi } from '../api';

export const UploadPage = () => {
  // Helper to generate random 6-digit code
  const generateRandom6Digit = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // Form state
  const [file, setFile] = useState(null);
  const [customFileId, setCustomFileId] = useState(generateRandom6Digit);
  const [expiryHours, setExpiryHours] = useState('168'); // Default 7 days (168h)

  // Status state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Notifications
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  const handleFileSelect = (selectedFile) => {
    // Validate max file size (50MB)
    const maxBytes = 50 * 1024 * 1024;
    if (selectedFile.size > maxBytes) {
      showToast('File exceeds the 50 MB limit. Please select a smaller file.', 'error');
      return;
    }

    // Check dangerous file extensions
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    const blockedExts = ['exe', 'bat', 'sh', 'js', 'msi', 'cmd', 'vbs', 'ps1'];
    if (blockedExts.includes(ext)) {
      showToast(`Files with .${ext} extension cannot be uploaded for security reasons.`, 'error');
      return;
    }

    setFile(selectedFile);
  };

  const handleFileRemove = () => {
    setFile(null);
  };

  const isCustomIdValid =
    !customFileId || /^[a-zA-Z0-9]{6}$/.test(customFileId.trim());

  const isFormValid =
    file !== null &&
    isCustomIdValid &&
    !isUploading;

  const previewShareUrl = `${window.location.origin}/f/${customFileId || '______'}`;

  const handleCopyPreviewUrl = async () => {
    try {
      await navigator.clipboard.writeText(previewShareUrl);
      setCopiedUrl(true);
      showToast('Share URL copied to clipboard!', 'success');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    if (customFileId && !/^[a-zA-Z0-9]{6}$/.test(customFileId.trim())) {
      showToast('File ID must be exactly 6 digits or alphanumeric characters.', 'error');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const response = await uploadFileApi(
        file,
        parseInt(expiryHours, 10),
        customFileId.trim(),
        (percent) => {
          setUploadProgress(percent);
        }
      );

      if (response.success) {
        setUploadedFile(response.data);
        showToast('File uploaded successfully with 6-digit access!', 'success');
      } else {
        showToast(response.message || 'Upload failed.', 'error');
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Network error during upload. Please try again.';
      showToast(errorMessage, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setCustomFileId(generateRandom6Digit());
    setExpiryHours('168');
    setUploadedFile(null);
    setUploadProgress(0);
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-6 sm:py-10 px-4 sm:px-6 space-y-10 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Main Upload / Success Card */}
      {uploadedFile ? (
        <CopyLinkBox
          fileData={uploadedFile}
          onReset={handleReset}
          onShowToast={showToast}
        />
      ) : (
        <div className="space-y-8">
          {/* Centered Hero Section */}
          <section className="text-center space-y-3 max-w-2xl mx-auto pt-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1F150C] text-[#E1DCC9] border border-[#830000]">
              <Zap className="w-3.5 h-3.5 text-[#FF0000]" />
              <span>Instant 6-Digit File Sharing</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#E1DCC9] tracking-tight leading-tight">
              Share Files with{' '}
              <span className="text-[#FF0000]">6-Digit ID</span>
            </h1>

            <p className="text-xs sm:text-sm md:text-base text-[#E1DCC9]/70 leading-relaxed max-w-lg mx-auto">
              Upload any file, get a 6-digit code, and share it instantly. No signup. No password. Just simple, secure sharing.
            </p>
          </section>

          {/* Upload Form Container */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Primary Drag & Drop Card */}
            <Dropzone
              selectedFile={file}
              onFileSelect={handleFileSelect}
              onFileRemove={handleFileRemove}
              disabled={isUploading}
              maxSizeMB={50}
            />

            {/* 6-DIGIT FILE ID & SHARE LINK SECTION */}
            <div className="p-5 sm:p-6 bg-[#1F150C] rounded-2xl border border-[#412D15] space-y-4">
              <div className="flex items-center justify-between border-b border-[#412D15] pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#E1DCC9] flex items-center gap-2">
                  <Hash className="w-4 h-4 text-[#FF0000]" />
                  6-DIGIT FILE ID &amp; SHARE LINK
                </span>
                <span className="text-[11px] font-mono text-[#E1DCC9]/60">
                  Custom or Auto-Generated
                </span>
              </div>

              {/* Row 1: 6-Digit ID input + Character counter + Generate button */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E1DCC9]/50">
                      <Hash className="w-4 h-4 text-[#BC0202]" />
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={customFileId}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
                        setCustomFileId(val);
                      }}
                      disabled={isUploading}
                      placeholder="539431"
                      className="w-full pl-10 pr-14 py-3 text-base font-mono tracking-widest font-bold bg-[#000000] border border-[#412D15] rounded-xl focus:border-[#FF0000] outline-none text-[#E1DCC9] uppercase placeholder-[#E1DCC9]/30 disabled:opacity-50 transition-colors"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs font-mono text-[#E1DCC9]/50">
                      {customFileId.length}/6
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCustomFileId(generateRandom6Digit())}
                    disabled={isUploading}
                    className="px-4 py-3 rounded-xl border border-[#412D15] bg-[#1F150C] hover:bg-[#412D15] text-[#E1DCC9] font-semibold text-xs flex items-center justify-center gap-2 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                    title="Generate a new random 6-digit code"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#BC0202]" />
                    <span>Generate New Code</span>
                  </button>
                </div>

                {/* Row 2: Share URL + Copy Button */}
                <div className="pt-2 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E1DCC9]/60">
                    Share URL
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E1DCC9]/50">
                        <Link2 className="w-4 h-4 text-[#BC0202]" />
                      </div>
                      <input
                        type="text"
                        readOnly
                        value={previewShareUrl}
                        className="w-full pl-10 pr-4 py-2.5 text-xs font-mono bg-[#000000] border border-[#412D15] rounded-xl text-[#E1DCC9] outline-none select-all"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPreviewUrl}
                      disabled={isUploading}
                      className="px-4 py-2.5 rounded-xl bg-[#412D15] hover:bg-[#830000] text-[#E1DCC9] hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#FF0000]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* LINK EXPIRATION CARD */}
            <div className="p-5 sm:p-6 bg-[#1F150C] rounded-2xl border border-[#412D15] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E1DCC9]">
                <Clock className="w-4 h-4 text-[#BC0202]" />
                <span>Link Expiration</span>
              </div>
              <p className="text-xs text-[#E1DCC9]/60 leading-relaxed">
                After expiration, the file and DB record are automatically wiped permanently.
              </p>
              <div className="relative pt-1">
                <select
                  value={expiryHours}
                  onChange={(e) => setExpiryHours(e.target.value)}
                  disabled={isUploading}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm bg-[#000000] border border-[#412D15] rounded-xl focus:border-[#FF0000] outline-none text-[#E1DCC9] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <option value="168">7 Days (Standard)</option>
                  <option value="24">24 Hours (1 Day)</option>
                  <option value="1">1 Hour (Quick share)</option>
                </select>
              </div>
            </div>

            {/* Upload Progress Bar (when active) */}
            {isUploading && (
              <div className="p-4 bg-[#1F150C] rounded-2xl border border-[#830000]">
                <ProgressBar
                  progress={uploadProgress}
                  statusText={
                    uploadProgress < 100
                      ? 'Uploading & Encrypting file...'
                      : 'Finalizing secure link on server...'
                  }
                />
              </div>
            )}

            {/* PRIMARY CTA: Upload File → */}
            <button
              type="submit"
              disabled={!isFormValid}
              className={`w-full py-4 px-6 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-150 ${
                isFormValid
                  ? 'bg-[#FF0000] hover:bg-[#BC0202] active:bg-[#830000] text-white shadow-sm cursor-pointer'
                  : 'bg-[#412D15]/50 text-[#E1DCC9]/30 border border-[#412D15] cursor-not-allowed'
              }`}
            >
              {isUploading ? (
                <span>Uploading &amp; Securing...</span>
              ) : (
                <>
                  <span>Upload File</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* 4 COMPACT FEATURE CARDS */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
            {[
              {
                icon: UserCheck,
                title: 'No Registration',
                desc: 'Share instantly'
              },
              {
                icon: Shield,
                title: 'Secure & Private',
                desc: 'Files auto-expire'
              },
              {
                icon: FileText,
                title: 'All File Types',
                desc: 'Documents, images, videos...'
              },
              {
                icon: Zap,
                title: 'Fast & Reliable',
                desc: 'Global CDN delivery'
              }
            ].map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  className="p-4 bg-[#1F150C] border border-[#412D15] hover:border-[#830000] rounded-2xl transition-all duration-150 hover:-translate-y-0.5 space-y-2"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#000000] border border-[#412D15] flex items-center justify-center text-[#BC0202]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#E1DCC9]">{feat.title}</h3>
                    <p className="text-[11px] text-[#E1DCC9]/60 mt-0.5">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </section>

          {/* SUPPORTED FORMATS & COMPATIBILITY SECTION */}
          <section className="bg-[#1F150C] border border-[#412D15] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="border-b border-[#412D15] pb-4 space-y-1">
              <h2 className="text-base font-bold text-[#E1DCC9]">
                Supported Formats &amp; Compatibility
              </h2>
              <p className="text-xs text-[#E1DCC9]/60">
                SecureShare supports any file type with smart browser previews.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* LEFT: Preview Supported (In-Browser) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BC0202]">
                  <Eye className="w-4 h-4" />
                  <span>Preview Supported (In-Browser)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { name: 'PDF', icon: FileText },
                    { name: 'PowerPoint', icon: Presentation },
                    { name: 'Word', icon: FileText },
                    { name: 'Excel / CSV', icon: FileSpreadsheet },
                    { name: 'Images', icon: ImageIcon },
                    { name: 'Video & Audio', icon: Video },
                  ].map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={idx}
                        className="p-2.5 bg-[#000000] rounded-xl border border-[#412D15] flex items-center gap-2 text-xs font-semibold text-[#E1DCC9]"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#BC0202] shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: Download Supported (Secure Direct Transfer) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E1DCC9]">
                  <Archive className="w-4 h-4 text-[#830000]" />
                  <span>Download Supported (Secure Direct Transfer)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { name: 'ZIP', ext: 'ZIP' },
                    { name: 'RAR', ext: 'RAR' },
                    { name: 'JSON', ext: 'JSON' },
                    { name: 'XML', ext: 'XML' },
                    { name: 'Android APK', ext: 'APK' },
                    { name: 'Executable EXE', ext: 'EXE' },
                    { name: 'Binary BIN', ext: 'BIN' },
                    { name: 'All Formats', ext: '*' },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-[#000000] rounded-xl border border-[#412D15] flex items-center justify-between text-xs font-semibold text-[#E1DCC9]"
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="text-[10px] font-mono bg-[#1F150C] text-[#E1DCC9]/60 px-1 py-0.5 rounded border border-[#412D15] shrink-0">
                        {item.ext}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default UploadPage;
