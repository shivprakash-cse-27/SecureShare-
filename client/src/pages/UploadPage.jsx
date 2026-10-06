import React, { useState } from 'react';
import {
  Clock,
  ArrowRight,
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
  Video,
  Music,
  Code2,
  UploadCloud,
  ChevronDown,
  Shield
} from 'lucide-react';

import { useBrandTheme } from '../context/ThemeContext';
import Dropzone from '../components/Dropzone';
import ProgressBar from '../components/ProgressBar';
import CopyLinkBox from '../components/CopyLinkBox';
import Toast from '../components/Toast';
import { uploadFileApi } from '../api';

export const UploadPage = () => {
  const { theme } = useBrandTheme();
  const isCrimson = theme === 'crimson';

  const generateRandom6Digit = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // Form state
  const [file, setFile] = useState(null);
  const [customFileId, setCustomFileId] = useState(generateRandom6Digit);
  const [expiryHours, setExpiryHours] = useState('168');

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
    const maxBytes = 50 * 1024 * 1024;
    if (selectedFile.size > maxBytes) {
      showToast('File exceeds the 50 MB limit. Please select a smaller file.', 'error');
      return;
    }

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
    <div className="w-full max-w-4xl mx-auto py-6 sm:py-10 px-4 sm:px-6 space-y-8 animate-in fade-in duration-200">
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
          {/* Hero Section matching both screenshots */}
          <section className="text-center space-y-3 max-w-2xl mx-auto pt-2 relative">
            {/* Left Floating Format Tiles */}
            <div className="hidden lg:flex flex-col gap-3 absolute -left-28 top-2 pointer-events-none select-none">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-600 to-red-800 p-2 text-white shadow-xl flex items-center justify-center transform -rotate-6">
                <FileText className="w-6 h-6" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-2 text-white shadow-xl flex items-center justify-center transform rotate-6 ml-6">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 p-2 text-white shadow-xl flex items-center justify-center transform -rotate-3 ml-2">
                <FileText className="w-6 h-6" />
              </div>
            </div>

            {/* Right Floating Format Tiles */}
            <div className="hidden lg:flex flex-col gap-3 absolute -right-28 top-0 pointer-events-none select-none">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-800 p-2 text-white shadow-xl flex items-center justify-center transform rotate-12">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-600 to-orange-800 p-2 text-white shadow-xl flex items-center justify-center transform -rotate-6 ml-8">
                <Video className="w-6 h-6" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-950 border border-[#412D15] p-2 text-white shadow-xl flex items-center justify-center transform rotate-3">
                <Code2 className="w-6 h-6" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-600 to-cyan-800 p-2 text-white shadow-xl flex items-center justify-center transform -rotate-12 ml-6">
                <Music className="w-6 h-6" />
              </div>
            </div>

            {/* Top Pill Badge */}
            <div className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#1F150C] border transition-colors ${
              isCrimson
                ? 'border-[#830000] text-[#FF0000]'
                : 'border-[#412D15] text-[#E1DCC9]'
            }`}>
              <Zap className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
              <span>Instant 6-Digit File Sharing</span>
            </div>

            {/* Big Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#E1DCC9] tracking-tight leading-tight">
              Share Files with<br />
              <span className={isCrimson ? 'text-white drop-shadow-[0_0_20px_rgba(255,0,0,0.45)]' : 'text-[#E1DCC9]'}>
                6-Digit ID
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm text-[#E1DCC9]/70 leading-relaxed max-w-md mx-auto">
              Upload any file, get a 6-digit code, and share it instantly.<br />
              No signup. No password. Just simple, secure sharing.
            </p>
          </section>

          {/* Upload Form Container */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Primary Drag & Drop Card */}
            <Dropzone
              selectedFile={file}
              onFileSelect={handleFileSelect}
              onFileRemove={handleFileRemove}
              disabled={isUploading}
              maxSizeMB={50}
            />

            {/* 6-DIGIT FILE ID & SHARE LINK SECTION */}
            <div className={`p-5 sm:p-6 bg-[#1F150C] rounded-2xl border space-y-3.5 transition-colors ${
              isCrimson ? 'border-[#830000]/60' : 'border-[#412D15]'
            }`}>
              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#E1DCC9] flex items-center gap-2">
                  <Link2 className={`w-4 h-4 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                  6-DIGIT FILE ID &amp; SHARE LINK
                </span>
                <span className="text-[11px] font-mono text-[#E1DCC9]/60">
                  Custom or Auto-Generated
                </span>
              </div>

              {/* Row 1: 6-Digit ID Box + Character Counter + Generate Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E1DCC9]/50">
                    <Link2 className={`w-4 h-4 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]/70'}`} />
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
                    className={`w-full pl-10 pr-14 py-3 text-base font-mono tracking-widest font-bold bg-[#000000] border rounded-xl outline-none text-[#E1DCC9] uppercase placeholder-[#E1DCC9]/30 disabled:opacity-50 transition-colors ${
                      isCrimson
                        ? 'border-[#830000]/70 focus:border-[#FF0000]'
                        : 'border-[#412D15] focus:border-[#E1DCC9]'
                    }`}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs font-mono text-[#E1DCC9]/50">
                    {customFileId.length}/6
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCustomFileId(generateRandom6Digit())}
                  disabled={isUploading}
                  className={`px-4 py-3 rounded-xl border bg-[#1F150C] text-[#E1DCC9] font-semibold text-xs flex items-center justify-center gap-2 transition-colors shrink-0 disabled:opacity-50 cursor-pointer shadow-sm ${
                    isCrimson
                      ? 'border-[#830000] hover:bg-[#830000]/25'
                      : 'border-[#412D15] hover:bg-[#412D15]'
                  }`}
                  title="Generate a new random 6-digit code"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                  <span>Generate New Code</span>
                </button>
              </div>

              {/* Row 2: Share URL Box + Copy Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E1DCC9]/50">
                    <Link2 className={`w-4 h-4 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]/60'}`} />
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={previewShareUrl}
                    className={`w-full pl-10 pr-4 py-2.5 text-xs font-mono bg-[#000000] border rounded-xl text-[#E1DCC9]/90 outline-none select-all ${
                      isCrimson ? 'border-[#830000]/50' : 'border-[#412D15]'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCopyPreviewUrl}
                  disabled={isUploading}
                  className={`px-4 py-2.5 rounded-xl bg-[#000000] border text-[#E1DCC9] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                    isCrimson
                      ? 'border-[#830000] hover:bg-[#830000]/30 hover:border-[#FF0000]'
                      : 'border-[#412D15] hover:bg-[#412D15]'
                  }`}
                  title="Copy link"
                >
                  {copiedUrl ? (
                    <>
                      <Check className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[#E1DCC9]/50 pt-0.5">
                Share this link or 6-digit code with anyone to access the file.
              </p>
            </div>

            {/* LINK EXPIRATION CARD */}
            <div className={`p-4 sm:p-5 bg-[#1F150C] rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
              isCrimson ? 'border-[#830000]/60' : 'border-[#412D15]'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-[#000000] border flex items-center justify-center shrink-0 ${
                  isCrimson ? 'border-[#830000] text-[#FF0000]' : 'border-[#412D15] text-[#E1DCC9]'
                }`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#E1DCC9]">
                    Link Expiration
                  </h3>
                  <p className="text-[11px] text-[#E1DCC9]/60">
                    After expiration, the file and DB record will be permanently deleted.
                  </p>
                </div>
              </div>

              <div className="relative shrink-0">
                <select
                  value={expiryHours}
                  onChange={(e) => setExpiryHours(e.target.value)}
                  disabled={isUploading}
                  className={`appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-[#000000] border rounded-xl outline-none text-[#E1DCC9] transition-colors cursor-pointer disabled:opacity-50 ${
                    isCrimson ? 'border-[#830000] focus:border-[#FF0000]' : 'border-[#412D15] focus:border-[#E1DCC9]'
                  }`}
                >
                  <option value="168">🕒 7 Days (Standard)</option>
                  <option value="24">🕒 24 Hours (1 Day)</option>
                  <option value="1">🕒 1 Hour (Quick share)</option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[#E1DCC9]/60">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Upload Progress Bar (when active) */}
            {isUploading && (
              <div className={`p-4 bg-[#1F150C] rounded-2xl border ${
                isCrimson ? 'border-[#FF0000]' : 'border-[#412D15]'
              }`}>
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
              className={`w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-200 shadow-md ${
                isFormValid
                  ? isCrimson
                    ? 'bg-gradient-to-r from-[#FF0000] via-[#BC0202] to-[#830000] hover:brightness-110 text-white shadow-[#FF0000]/30 active:scale-[0.99] cursor-pointer'
                    : 'bg-gradient-to-r from-[#E1DCC9] via-[#D5CCA6] to-[#C8BEA0] hover:from-white hover:to-[#E1DCC9] text-[#1F150C] shadow-[#412D15]/40 active:scale-[0.99] cursor-pointer'
                  : 'bg-[#412D15]/60 text-[#E1DCC9]/30 border border-[#412D15] cursor-not-allowed shadow-none'
              }`}
            >
              {isUploading ? (
                <span>Uploading &amp; Securing...</span>
              ) : (
                <>
                  <UploadCloud className={`w-5 h-5 ${isCrimson ? 'text-white' : 'text-[#1F150C]'}`} />
                  <span>Upload File</span>
                  <ArrowRight className={`w-5 h-5 ${isCrimson ? 'text-white' : 'text-[#1F150C]'}`} />
                </>
              )}
            </button>
          </form>

          {/* 4 COMPACT FEATURE CARDS */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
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
                  className={`p-4 bg-[#1F150C] border rounded-2xl transition-all duration-150 hover:-translate-y-0.5 space-y-2 flex flex-col justify-between ${
                    isCrimson
                      ? 'border-[#830000]/60 hover:border-[#FF0000]'
                      : 'border-[#412D15] hover:border-[#E1DCC9]/40'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl bg-[#000000] border flex items-center justify-center ${
                    isCrimson
                      ? 'border-[#830000]/60 text-[#FF0000]'
                      : 'border-[#412D15] text-[#E1DCC9]'
                  }`}>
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
          <section className={`bg-[#1F150C] border rounded-2xl p-6 sm:p-8 space-y-6 transition-colors ${
            isCrimson ? 'border-[#830000]/60' : 'border-[#412D15]'
          }`}>
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4 ${
              isCrimson ? 'border-[#830000]/40' : 'border-[#412D15]'
            }`}>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#E1DCC9]">
                  Supported Formats &amp; Compatibility
                </h2>
                <p className="text-xs text-[#E1DCC9]/60 mt-0.5">
                  SecureShare supports any file type with smart browser previews.
                </p>
              </div>
              <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'
              }`}>
                <UploadCloud className="w-4 h-4" />
                <span>Universal Cloud Delivery</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* LEFT: Preview Supported (In-Browser) */}
              <div className="space-y-3">
                <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                  isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'
                }`}>
                  <Eye className="w-4 h-4" />
                  <span>Preview Supported (In-Browser)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { name: 'PDF', icon: FileText, color: 'text-red-500' },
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
                        className={`p-2.5 bg-[#000000] rounded-xl border flex items-center gap-2 text-xs font-semibold text-[#E1DCC9] ${
                          isCrimson ? 'border-[#830000]/50' : 'border-[#412D15]'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${item.color} shrink-0`} />
                        <span className="truncate">{item.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: Download Supported (Secure Direct Transfer) */}
              <div className="space-y-3">
                <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                  isCrimson ? 'text-[#BC0202]' : 'text-[#E1DCC9]'
                }`}>
                  <Archive className="w-4 h-4" />
                  <span>Download Supported (Secure Direct Transfer)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { name: 'ZIP', ext: 'ZIP' },
                    { name: 'RAR', ext: 'RAR' },
                    { name: 'JSON', ext: 'JSON' },
                    { name: 'XML', ext: 'XML' },
                    { name: 'Android (APK)', ext: 'APK' },
                    { name: 'Executable (EXE)', ext: 'EXE' },
                    { name: 'Binary (BIN)', ext: 'BIN' },
                    { name: 'All Formats', ext: '*' },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 bg-[#000000] rounded-xl border flex items-center justify-between text-xs font-semibold text-[#E1DCC9] ${
                        isCrimson ? 'border-[#830000]/50' : 'border-[#412D15]'
                      }`}
                    >
                      <span className="truncate">{item.name}</span>
                      <span className={`text-[10px] font-mono bg-[#1F150C] px-1 py-0.5 rounded border shrink-0 ${
                        isCrimson ? 'border-[#830000]/50 text-[#FF0000]' : 'border-[#412D15] text-[#E1DCC9]/60'
                      }`}>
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
