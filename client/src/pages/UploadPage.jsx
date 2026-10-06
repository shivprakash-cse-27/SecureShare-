import React, { useState } from 'react';
import {
  Shield,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  FileSpreadsheet,
  FileCode,
  Archive,
  DownloadCloud,
  Eye,
  Clock,
  Sparkles,
  ArrowRight,
  Info,
  Presentation,
  Hash,
  RefreshCw,
  Link2
} from 'lucide-react';

import Dropzone from '../components/Dropzone';
import PasswordInput from '../components/PasswordInput';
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
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [customFileId, setCustomFileId] = useState(generateRandom6Digit);
  const [expiryHours, setExpiryHours] = useState('168'); // Default 7 days (168h)

  // Status state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState(null);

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
    password.length >= 6 &&
    password === confirmPassword &&
    isCustomIdValid &&
    !isUploading;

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
        password,
        parseInt(expiryHours, 10),
        customFileId.trim(),
        (percent) => {
          setUploadProgress(percent);
        }
      );

      if (response.success) {
        setUploadedFile(response.data);
        showToast('File successfully encrypted and uploaded!', 'success');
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
    setPassword('');
    setConfirmPassword('');
    setCustomFileId(generateRandom6Digit());
    setExpiryHours('168');
    setUploadedFile(null);
    setUploadProgress(0);
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-4 sm:py-8 px-4 sm:px-6 space-y-10 animate-in fade-in duration-300">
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
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-soft-lg space-y-8">
          {/* Main Card Header */}
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-300 border border-brand-200 dark:border-brand-800 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Zero-Knowledge Architecture</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              Share Your Files Securely
            </h1>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              Upload any file, set a password, and get a secure shareable link.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Drag & Drop Area */}
            <Dropzone
              selectedFile={file}
              onFileSelect={handleFileSelect}
              onFileRemove={handleFileRemove}
              disabled={isUploading}
              maxSizeMB={50}
            />

            {/* Password Section */}
            <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-slate-950/50 rounded-2xl border border-slate-200/60 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-brand-500" />
                  Protection Settings
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Password is required to decrypt
                </span>
              </div>

              <PasswordInput
                password={password}
                setPassword={setPassword}
                confirmPassword={confirmPassword}
                setConfirmPassword={setConfirmPassword}
                disabled={isUploading}
                requireConfirm={true}
              />
            </div>

            {/* 6-Digit File ID & Share Link Section (User can give own 6-digit ID) */}
            <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-slate-950/50 rounded-2xl border border-slate-200/60 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-brand-500" />
                  6-Digit File ID &amp; Share Link
                </span>
                <span className="text-xs text-brand-600 dark:text-brand-400 font-medium">
                  Custom or Auto-Generated
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Link2 className="w-4 h-4 text-brand-500" />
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
                      placeholder="e.g. 123456"
                      className="w-full pl-10 pr-14 py-2.5 text-sm font-mono tracking-widest font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none text-slate-900 dark:text-slate-100 transition-all uppercase placeholder-slate-400 disabled:opacity-50"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[11px] font-mono text-slate-400">
                      {customFileId.length}/6
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCustomFileId(generateRandom6Digit())}
                    disabled={isUploading}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 disabled:opacity-50 shadow-xs cursor-pointer"
                    title="Generate a new random 6-digit code"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-brand-500" />
                    <span>Generate New Code</span>
                  </button>
                </div>

                {/* Live Link Preview */}
                <div className="flex items-center justify-between text-xs px-1">
                  <p className="text-slate-500 dark:text-slate-400 truncate">
                    Share Link:{' '}
                    <span className="font-mono text-brand-600 dark:text-brand-400 font-bold">
                      {window.location.origin}/f/{customFileId || '______'}
                    </span>
                  </p>
                  {customFileId && customFileId.length < 6 && (
                    <span className="text-amber-500 font-medium text-[11px]">
                      Must be 6 digits
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Aap apna pasandida 6-digit File ID / Code daal sakte hain (jaise 123456 ya alphanumeric), ya "Generate New Code" click kar sakte hain.
                </p>
              </div>
            </div>

            {/* Expiration Settings */}
            <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-slate-950/50 rounded-2xl border border-slate-200/60 dark:border-slate-800 space-y-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Link Expiration
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <select
                  value={expiryHours}
                  onChange={(e) => setExpiryHours(e.target.value)}
                  disabled={isUploading}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none text-slate-900 dark:text-slate-100 transition-all cursor-pointer disabled:opacity-50"
                >
                  <option value="1">1 Hour (Quick share)</option>
                  <option value="24">24 Hours (1 Day)</option>
                  <option value="168">7 Days (Standard)</option>
                </select>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                After expiration, the file and DB record are automatically wiped permanently.
              </p>
            </div>

            {/* Upload Progress Bar (when active) */}
            {isUploading && (
              <div className="p-4 bg-brand-50/50 dark:bg-brand-950/20 rounded-2xl border border-brand-200/60 dark:border-brand-900/60">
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

            {/* Primary Gradient Upload Button */}
            <button
              type="submit"
              disabled={!isFormValid}
              className={`w-full py-3.5 px-6 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-200 shadow-md ${
                isFormValid
                  ? 'bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white shadow-brand-500/25 active:scale-[0.99] cursor-pointer'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
              }`}
            >
              {isUploading ? (
                <span>Encrypting &amp; Uploading...</span>
              ) : (
                <>
                  <DownloadCloud className="w-5 h-5 rotate-180" />
                  <span>Upload File</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Supported Files & Formats Showcase */}
      <div className="bg-white/60 dark:bg-slate-900/60 backdrop-blur border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Supported Formats &amp; Compatibility
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              SecureShare supports any file type with smart browser previews.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 font-medium">
            <Info className="w-3.5 h-3.5" />
            <span>Universal Cloud Delivery</span>
          </div>
        </div>

        {/* Highlight Note */}
        <div className="p-3.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200/60 dark:border-brand-900/60 text-xs text-brand-900 dark:text-brand-200 leading-relaxed font-medium">
          &ldquo;Any file can be uploaded and downloaded. Supported formats can also be previewed in your browser.&rdquo;
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Preview Supported Category */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Eye className="w-4 h-4" />
              <span>Preview Supported (In-Browser)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { name: 'PDF', icon: FileText, color: 'text-rose-500' },
                { name: 'PowerPoint', icon: Presentation, color: 'text-orange-500' },
                { name: 'Word (DOCX)', icon: FileText, color: 'text-blue-500' },
                { name: 'Excel / CSV', icon: FileSpreadsheet, color: 'text-emerald-500' },
                { name: 'Images', icon: ImageIcon, color: 'text-purple-500' },
                { name: 'Video & Audio', icon: Video, color: 'text-pink-500' },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="p-2.5 bg-slate-50 dark:bg-slate-950/70 rounded-xl border border-slate-100 dark:border-slate-800/80 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    <Icon className={`w-4 h-4 ${item.color}`} />
                    <span>{item.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Download Supported Category */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Archive className="w-4 h-4 text-amber-500" />
              <span>Download Supported (Secure Direct Transfer)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { name: 'ZIP Archive', ext: 'ZIP' },
                { name: 'RAR File', ext: 'RAR' },
                { name: 'JSON Data', ext: 'JSON' },
                { name: 'XML Data', ext: 'XML' },
                { name: 'Android APK', ext: 'APK' },
                { name: 'Executables', ext: 'EXE' },
                { name: 'Binaries', ext: 'BIN' },
                { name: 'All Formats', ext: '*' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-slate-50 dark:bg-slate-950/70 rounded-xl border border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  <span className="truncate">{item.name}</span>
                  <span className="text-[10px] font-mono bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1 py-0.5 rounded">
                    {item.ext}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
