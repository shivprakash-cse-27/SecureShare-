import React, { useState, useEffect } from 'react';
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
  Shield,
  AlertCircle
} from 'lucide-react';

import Dropzone from '../components/Dropzone';
import ProgressBar from '../components/ProgressBar';
import CopyLinkBox from '../components/CopyLinkBox';
import Toast from '../components/Toast';
import { uploadFileApi, checkFileIdApi } from '../api';

export const UploadPage = () => {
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

  // 6-Digit ID Uniqueness Verification State
  const [isIdAssigned, setIsIdAssigned] = useState(false);
  const [idCheckStatus, setIdCheckStatus] = useState(null); // 'available' | 'assigned' | 'checking' | null

  // Notifications
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Real-time debounced check when user enters 6 digits
  useEffect(() => {
    const trimmed = customFileId ? customFileId.trim() : '';
    if (trimmed.length !== 6 || !/^[a-zA-Z0-9]{6}$/.test(trimmed)) {
      setIsIdAssigned(false);
      setIdCheckStatus(null);
      return;
    }

    let isMounted = true;
    setIdCheckStatus('checking');

    const timer = setTimeout(async () => {
      try {
        const res = await checkFileIdApi(trimmed);
        if (!isMounted) return;
        if (res.available === false) {
          setIsIdAssigned(true);
          setIdCheckStatus('assigned');
        } else {
          setIsIdAssigned(false);
          setIdCheckStatus('available');
        }
      } catch {
        if (isMounted) {
          setIsIdAssigned(false);
          setIdCheckStatus(null);
        }
      }
    }, 350);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [customFileId]);

  const handleGenerateNewCode = () => {
    const newCode = generateRandom6Digit();
    setCustomFileId(newCode);
    setIsIdAssigned(false);
    setIdCheckStatus(null);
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

    if (customFileId && !/^[a-zA-Z0-9]{6}$/.test(customFileId.trim())) {
      showToast('File ID must be exactly 6 digits or alphanumeric characters.', 'error');
      return;
    }

    // Guard against collision before sending upload payload
    if (isIdAssigned) {
      showToast('6-Digit ID already assigned! Please choose or generate another code.', 'error');
      return;
    }

    if (!isFormValid) return;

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
      const status = error.response?.status;
      const apiMessage = error.response?.data?.message;

      // Handle collision (409 Conflict)
      if (
        status === 409 ||
        apiMessage?.toLowerCase().includes('already assigned') ||
        apiMessage?.toLowerCase().includes('already taken')
      ) {
        setIsIdAssigned(true);
        setIdCheckStatus('assigned');
        showToast(apiMessage || '6-Digit ID already assigned. Please choose or generate another code.', 'error');
      } else {
        const errorMessage =
          apiMessage ||
          error.message ||
          'Network error during upload. Please try again.';
        showToast(errorMessage, 'error');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setCustomFileId(generateRandom6Digit());
    setIsIdAssigned(false);
    setIdCheckStatus(null);
    setExpiryHours('168');
    setUploadedFile(null);
    setUploadProgress(0);
  };

  return (
    <div className="w-full max-w-4xl xl:max-w-[920px] 2xl:max-w-[960px] mx-auto py-6 2xl:py-8 px-4 sm:px-6 space-y-6 2xl:space-y-8 animate-in fade-in duration-200">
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
        <div className="space-y-6 2xl:space-y-7">
          {/* Hero Section — Identical components and positions in both themes */}
          <section className="text-center space-y-3 2xl:space-y-4 max-w-2xl 2xl:max-w-3xl mx-auto pt-2 2xl:pt-4 relative">
            {/* Left Floating Format Tiles with animations matching reference image */}
            <div className="hidden lg:flex flex-col gap-3.5 absolute -left-28 xl:-left-36 2xl:-left-44 top-0 2xl:top-2 pointer-events-none select-none z-10">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-red-600 via-red-700 to-rose-900 p-2.5 text-white shadow-[0_0_20px_rgba(220,38,38,0.45)] border border-red-400/30 flex items-center justify-center transform -rotate-6 animate-float-slow">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-900 p-2.5 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] border border-emerald-400/30 flex items-center justify-center transform rotate-6 ml-7 animate-float-delayed">
                <FileSpreadsheet className="w-6 h-6 text-white" />
              </div>
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 p-2.5 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)] border border-blue-400/30 flex items-center justify-center transform -rotate-3 ml-2 animate-float-reverse">
                <FileText className="w-6 h-6 text-white" />
              </div>
            </div>

            {/* Right Floating Format Tiles with animations matching reference image */}
            <div className="hidden lg:flex flex-col gap-3.5 absolute -right-28 xl:-right-36 2xl:-right-44 -top-2 2xl:top-0 pointer-events-none select-none z-10">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-950 p-2.5 text-white shadow-[0_0_20px_rgba(147,51,234,0.45)] border border-purple-400/30 flex items-center justify-center transform rotate-12 animate-float-slow">
                <ImageIcon className="w-6 h-6 text-white" />
              </div>
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-600 to-red-700 p-2.5 text-white shadow-[0_0_20px_rgba(249,115,22,0.45)] border border-orange-400/30 flex items-center justify-center transform -rotate-6 ml-8 animate-float-delayed">
                <Video className="w-6 h-6 text-white" />
              </div>
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-zinc-800 via-zinc-900 to-black border border-zinc-700/60 p-2.5 text-white shadow-[0_0_20px_rgba(255,255,255,0.15)] flex items-center justify-center transform rotate-3 animate-float-reverse">
                <Code2 className="w-6 h-6 text-white" />
              </div>
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-cyan-500 via-cyan-600 to-blue-800 p-2.5 text-white shadow-[0_0_20px_rgba(6,182,212,0.45)] border border-cyan-400/30 flex items-center justify-center transform -rotate-12 ml-6 animate-float-slow">
                <Music className="w-6 h-6 text-white" />
              </div>
            </div>

            {/* Top Pill Badge */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] transition-colors duration-200">
              <Zap className="w-3.5 h-3.5 text-[var(--badge-text)]" />
              <span>Instant 6-Digit File Sharing</span>
            </div>

            {/* Big Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl 2xl:text-[54px] font-extrabold text-[var(--text-primary)] tracking-tight leading-tight">
              Share Files with<br />
              <span className="text-[var(--text-primary)]">
                6-Digit ID
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-md 2xl:max-w-lg mx-auto">
              Upload any file, get a 6-digit code, and share it instantly.<br />
              No signup. No password. Just simple, secure sharing.
            </p>
          </section>

          {/* Upload Form Container */}
          <form onSubmit={handleSubmit} className="space-y-4 2xl:space-y-5">
            {/* Primary Drag & Drop Card */}
            <Dropzone
              selectedFile={file}
              onFileSelect={handleFileSelect}
              onFileRemove={handleFileRemove}
              disabled={isUploading}
              maxSizeMB={50}
            />

            {/* 6-DIGIT FILE ID & SHARE LINK SECTION */}
            <div className="p-5 sm:p-6 bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] space-y-3.5 transition-colors duration-200">
              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[var(--accent-cta)]" />
                  6-DIGIT FILE ID &amp; SHARE LINK
                </span>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Custom or Auto-Generated
                </span>
              </div>

              {/* Row 1: 6-Digit ID Box + Character Counter + Generate Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                    <Link2 className="w-4 h-4 text-[var(--accent-cta)]" />
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={customFileId}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
                      setCustomFileId(val);
                      if (isIdAssigned) setIsIdAssigned(false);
                    }}
                    disabled={isUploading}
                    placeholder="539431"
                    className={`w-full pl-10 pr-14 py-3 text-base font-mono tracking-widest font-bold bg-[var(--bg-primary)] border rounded-xl outline-none text-[var(--text-primary)] uppercase placeholder-[var(--text-muted)] disabled:opacity-50 transition-colors duration-200 ${
                      isIdAssigned
                        ? 'border-red-500 focus:border-red-500 bg-red-500/5 text-red-200'
                        : 'border-[var(--border-subtle)] focus:border-[var(--border-focus)]'
                    }`}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-xs font-mono text-[var(--text-muted)]">
                    {customFileId.length}/6
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateNewCode}
                  disabled={isUploading}
                  className="px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] font-semibold text-xs flex items-center justify-center gap-2 transition-colors duration-200 shrink-0 disabled:opacity-50 cursor-pointer shadow-sm"
                  title="Generate a new random 6-digit code"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
                  <span>Generate New Code</span>
                </button>
              </div>

              {/* Collision Notification Banner */}
              {isIdAssigned && (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="flex items-center gap-2 font-medium">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>6-Digit ID already assigned</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateNewCode}
                    className="text-[11px] underline hover:text-white font-semibold cursor-pointer transition-colors"
                  >
                    Generate New Code
                  </button>
                </div>
              )}

              {/* Unique Available Indicator */}
              {!isIdAssigned && idCheckStatus === 'available' && customFileId.length === 6 && (
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--success-color)] font-medium px-1 animate-in fade-in duration-150">
                  <Check className="w-3.5 h-3.5" />
                  <span>6-Digit ID is unique &amp; available</span>
                </div>
              )}

              {/* Row 2: Share URL Box + Copy Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                    <Link2 className="w-4 h-4 text-[var(--accent-cta)]" />
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={previewShareUrl}
                    className="w-full pl-10 pr-4 py-2.5 text-xs font-mono bg-[var(--bg-primary)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] outline-none select-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCopyPreviewUrl}
                  disabled={isUploading}
                  className="px-4 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-focus)] text-[var(--text-primary)] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors duration-200 shrink-0 cursor-pointer"
                  title="Copy link"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[var(--text-muted)] pt-0.5">
                Share this link or 6-digit code with anyone to access the file.
              </p>
            </div>

            {/* LINK EXPIRATION CARD */}
            <div className="p-4 sm:p-5 bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[var(--accent-cta)]">
                  <Clock className="w-5 h-5 text-[var(--accent-cta)]" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Link Expiration
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    After expiration, the file and DB record are automatically wiped permanently.
                  </p>
                </div>
              </div>

              <div className="relative shrink-0">
                <select
                  value={expiryHours}
                  onChange={(e) => setExpiryHours(e.target.value)}
                  disabled={isUploading}
                  className="appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-[var(--bg-primary)] border border-[var(--border-subtle)] focus:border-[var(--border-focus)] rounded-xl outline-none text-[var(--text-primary)] transition-colors duration-200 cursor-pointer disabled:opacity-50"
                >
                  <option value="168">🕒 7 Days (Standard)</option>
                  <option value="24">🕒 24 Hours (1 Day)</option>
                  <option value="1">🕒 1 Hour (Quick share)</option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Upload Progress Bar (when active) */}
            {isUploading && (
              <div className="p-4 bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-focus)]">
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

            {/* PRIMARY CTA: Full-width Upload File → */}
            <button
              type="submit"
              disabled={!isFormValid}
              className={`w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-200 shadow-md ${
                isFormValid
                  ? 'active:scale-[0.99] cursor-pointer shadow-theme-cta'
                  : 'bg-[var(--surface-secondary)]/50 text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed shadow-none'
              }`}
              style={{
                background: isFormValid ? 'var(--cta-btn-bg)' : undefined,
                color: isFormValid ? 'var(--cta-btn-text)' : undefined
              }}
            >
              {isUploading ? (
                <span>Uploading &amp; Securing...</span>
              ) : (
                <>
                  <UploadCloud className="w-5 h-5 text-current" />
                  <span>Upload File</span>
                  <ArrowRight className="w-5 h-5 text-current" />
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
                  className="p-4 bg-[var(--surface-dark)] border border-[var(--border-subtle)] hover:border-[var(--border-focus)] rounded-2xl transition-all duration-150 hover:-translate-y-0.5 space-y-2 flex flex-col justify-between"
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center border transition-colors duration-200"
                    style={{
                      background: 'var(--card-icon-bg)',
                      borderColor: 'var(--card-icon-border)',
                      color: 'var(--card-icon-color)'
                    }}
                  >
                    <Icon className="w-4 h-4 text-current" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[var(--text-primary)]">{feat.title}</h3>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </section>

          {/* SUPPORTED FORMATS & COMPATIBILITY SECTION */}
          <section className="bg-[var(--surface-dark)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-6 transition-colors duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Supported Formats &amp; Compatibility
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  RSF supports any file type with smart browser previews.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-cta)]">
                <UploadCloud className="w-4 h-4" />
                <span>Universal Cloud Delivery</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* LEFT: Preview Supported (In-Browser) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-cta)]">
                  <Eye className="w-4 h-4" />
                  <span>PREVIEW SUPPORTED (IN-BROWSER)</span>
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
                        className="p-2.5 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-subtle)] flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]"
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
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Archive className="w-4 h-4 text-[var(--accent-cta)]" />
                  <span>DOWNLOAD SUPPORTED (SECURE DIRECT TRANSFER)</span>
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
                      className="p-2.5 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-subtle)] flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="text-[10px] font-mono bg-[var(--surface-dark)] text-[var(--accent-cta)] px-1 py-0.5 rounded border border-[var(--border-subtle)] shrink-0">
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
