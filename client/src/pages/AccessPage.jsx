import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Lock,
  Unlock,
  Download,
  Eye,
  EyeOff,
  AlertTriangle,
  ArrowLeft,
  FileQuestion,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Maximize2,
  Minimize2
} from 'lucide-react';

import { getFileInfoApi, verifyPasswordApi, getStreamUrl, getDownloadUrl } from '../api';
import FileInfoCard from '../components/FileInfoCard';
import FileViewer from '../components/FileViewer';
import Spinner from '../components/Spinner';
import Toast from '../components/Toast';
import { formatBytes } from '../utils/formatBytes';
import { getFileKind } from '../utils/getFileKind';
import { getFileIcon } from '../components/Dropzone';

export const AccessPage = () => {
  const { fileId } = useParams();

  // Loading & File Metadata State
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [fileInfo, setFileInfo] = useState(null);
  const [notFoundOrExpired, setNotFoundOrExpired] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Password Verification State
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  // Unlocked State (Stored in React Memory only)
  const [accessToken, setAccessToken] = useState(null);
  const [unlockedFile, setUnlockedFile] = useState(null);
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'details'
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Fullscreen toggle handler
  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      const rootElem = document.documentElement;
      if (rootElem.requestFullscreen) {
        rootElem.requestFullscreen().catch(() => {});
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Load initial file metadata on mount
  useEffect(() => {
    let isMounted = true;

    const fetchInfo = async () => {
      try {
        setLoadingInfo(true);
        setNotFoundOrExpired(false);
        setErrorMessage('');

        const response = await getFileInfoApi(fileId);
        if (isMounted) {
          if (response.success && response.data) {
            setFileInfo(response.data);
          } else {
            setNotFoundOrExpired(true);
            setErrorMessage(response.message || 'File not found or expired.');
          }
        }
      } catch (err) {
        if (isMounted) {
          setNotFoundOrExpired(true);
          setErrorMessage(
            err.response?.data?.message || 'File not found or has expired.'
          );
        }
      } finally {
        if (isMounted) {
          setLoadingInfo(false);
        }
      }
    };

    fetchInfo();

    return () => {
      isMounted = false;
    };
  }, [fileId]);

  // Handle password unlock submission
  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!password || isVerifying) return;

    setIsVerifying(true);
    setVerifyError('');

    try {
      const response = await verifyPasswordApi(fileId, password);
      if (response.success && response.data?.token) {
        setAccessToken(response.data.token);
        setUnlockedFile(response.data.file);
        setPassword('');
        showToast('Password verified! File decrypted.', 'success');
      } else {
        setVerifyError(response.message || 'Incorrect password.');
      }
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.message;

      if (status === 429) {
        setVerifyError('Too many attempts. Please try again later.');
      } else if (status === 423) {
        setVerifyError(msg || 'This file is temporarily locked due to failed attempts.');
      } else if (status === 401) {
        setVerifyError('Incorrect password');
      } else if (status === 404) {
        setVerifyError('This file has expired or was not found.');
      } else {
        setVerifyError(msg || 'An error occurred during verification. Please try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  // Handle session expiration callback from child viewers
  const handleSessionExpired = () => {
    setAccessToken(null);
    setUnlockedFile(null);
    showToast('Session expired, enter password again.', 'error');
  };

  // Loading Spinner Screen
  if (loadingInfo) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-4">
        <Spinner size="xl" className="text-brand-600 dark:text-brand-400" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Verifying secure file link...
        </p>
      </div>
    );
  }

  // Not Found / Expired Screen
  if (notFoundOrExpired || !fileInfo) {
    return (
      <div className="max-w-lg mx-auto py-12 px-4 text-center space-y-6 animate-in fade-in duration-300">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-lg shadow-rose-500/10">
          <AlertTriangle className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            File Not Found or Expired
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            {errorMessage || 'This file link is invalid, has expired, or was removed by its owner.'}
          </p>
        </div>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-all shadow-md shadow-brand-500/20"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Upload a New File</span>
          </Link>
        </div>
      </div>
    );
  }

  // Current file presentation data
  const currentFile = unlockedFile || fileInfo;
  const { originalName, mimeType, size } = currentFile;
  const { label } = getFileKind(originalName, mimeType);

  // URLs for unlocked state
  const streamUrl = accessToken ? getStreamUrl(fileId, accessToken) : '';
  const downloadUrl = accessToken ? getDownloadUrl(fileId, accessToken) : '';

  return (
    <div className="w-full max-w-5xl mx-auto py-4 sm:py-8 px-4 sm:px-6 space-y-8 animate-in fade-in duration-300">
      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* STATE 1: LOCKED STATE */}
      {!accessToken ? (
        <div className="max-w-xl mx-auto space-y-6">
          {/* File Information Card */}
          <FileInfoCard fileInfo={fileInfo} />

          {/* Password Unlock Form */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-soft-lg space-y-6">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Enter Password
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Provided by the sender to authorize decryption.
              </p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-1.5">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (verifyError) setVerifyError('');
                    }}
                    placeholder="Enter file password"
                    disabled={isVerifying}
                    className={`w-full pl-10 pr-11 py-3 text-sm bg-slate-50 dark:bg-slate-950 border rounded-xl outline-none transition-all text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 ${
                      verifyError
                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500'
                        : 'border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500'
                    }`}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Verification Error message */}
                {verifyError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2 animate-in fade-in duration-200">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{verifyError}</span>
                  </div>
                )}
              </div>

              {/* Unlock Button */}
              <button
                type="submit"
                disabled={!password || isVerifying}
                className={`w-full py-3.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 ${
                  password && !isVerifying
                    ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/25 active:scale-98 cursor-pointer'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
                }`}
              >
                {isVerifying ? (
                  <>
                    <Spinner size="sm" className="text-white" />
                    <span>Verifying &amp; Decrypting...</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>Unlock File</span>
                  </>
                )}
              </button>
            </form>

            {/* Subtle security note */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Your password is never stored in plain text.</span>
            </div>
          </div>
        </div>
      ) : (
        /* STATE 2: UNLOCKED STATE (File Viewer Dashboard) */
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Top Unlocked Toolbar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* File identity row */}
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 shrink-0">
                {getFileIcon(originalName, mimeType, 'w-6 h-6 sm:w-8 sm:h-8')}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                    {originalName}
                  </h2>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> Unlocked
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="font-mono">{formatBytes(size)}</span>
                  <span>&bull;</span>
                  <span>{label}</span>
                  <span>&bull;</span>
                  <span className="text-amber-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Session active
                  </span>
                </div>
              </div>
            </div>

            {/* Actions: View Toggle + Full Size Button + Primary Download Button */}
            <div className="flex items-center flex-wrap gap-2 shrink-0 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'preview' ? 'details' : 'preview')}
                className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm transition-colors text-center"
              >
                {viewMode === 'preview' ? 'File Details' : 'View File'}
              </button>

              {/* Full Size / Fullscreen Display Button (Requested by user) */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 text-center group"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-4 h-4 text-brand-500" />
                    <span>Exit Full Size</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4 text-brand-500 group-hover:scale-110 transition-transform" />
                    <span>Full Size</span>
                  </>
                )}
              </button>

              <a
                href={downloadUrl}
                download={originalName}
                className="flex-1 md:flex-initial px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-brand-500/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 text-center"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </a>
            </div>
          </div>

          {/* Viewer Area (Supports Standard and Full Size Theater Modes) */}
          <div
            id="viewer-root-container"
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 bg-slate-950 p-3 sm:p-5 flex flex-col h-screen w-screen overflow-hidden animate-in fade-in duration-200'
                : 'w-full'
            }
          >
            {/* Fullscreen Top Floating Bar */}
            {isFullscreen && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 mb-3 flex items-center justify-between text-xs text-white shrink-0 shadow-xl">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-1 rounded-lg bg-brand-500/20 text-brand-400">
                    {getFileIcon(originalName, mimeType, 'w-4 h-4')}
                  </div>
                  <span className="font-bold truncate max-w-xs sm:max-w-md">{originalName}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-brand-500/20 text-brand-300 font-semibold uppercase tracking-wider hidden sm:inline">
                    Full Size Display
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1.5 font-semibold transition-colors"
                  >
                    <Minimize2 className="w-4 h-4" />
                    <span>Exit Full Size</span>
                  </button>
                  <a
                    href={downloadUrl}
                    download={originalName}
                    className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white flex items-center gap-1.5 font-semibold transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            )}

            <div className={isFullscreen ? 'flex-1 overflow-auto rounded-2xl flex flex-col min-h-0' : 'w-full'}>
              {viewMode === 'details' && !isFullscreen ? (
                <FileInfoCard fileInfo={currentFile} />
              ) : (
                <FileViewer
                  file={currentFile}
                  streamUrl={streamUrl}
                  downloadUrl={downloadUrl}
                  onSessionExpired={handleSessionExpired}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={toggleFullscreen}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessPage;
