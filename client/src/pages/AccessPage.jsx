import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Download,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Sparkles,
  Maximize2,
  Minimize2
} from 'lucide-react';

import { getFileInfoApi, getStreamUrl, getDownloadUrl } from '../api';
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

  // View state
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

  // Loading Spinner Screen
  if (loadingInfo) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-4">
        <Spinner size="xl" className="text-brand-600 dark:text-brand-400" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Loading file via 6-digit ID...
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
            {errorMessage || 'This file link is invalid, has expired, or was removed.'}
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
  const currentFile = fileInfo;
  const { originalName, mimeType, size } = currentFile;
  const { label } = getFileKind(originalName, mimeType);

  // URLs for direct 6-digit access
  const streamUrl = getStreamUrl(fileId);
  const downloadUrl = getDownloadUrl(fileId);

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

      {/* Direct File Viewer Dashboard (No password needed) */}
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* Top Toolbar */}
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
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                  <Sparkles className="w-3 h-3" /> 6-Digit ID: {fileId}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span className="font-mono">{formatBytes(size)}</span>
                <span>&bull;</span>
                <span>{label}</span>
                <span>&bull;</span>
                <span className="text-emerald-500 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Ready to View
                </span>
              </div>
            </div>
          </div>

          {/* Actions: View Toggle + Full Size Button + Primary Download Button */}
          <div className="flex items-center flex-wrap gap-2 shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'preview' ? 'details' : 'preview')}
              className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm transition-colors text-center cursor-pointer"
            >
              {viewMode === 'preview' ? 'File Details' : 'View File'}
            </button>

            {/* Full Size / Fullscreen Display Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 text-center group cursor-pointer"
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
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1.5 font-semibold transition-colors cursor-pointer"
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
                isFullscreen={isFullscreen}
                onToggleFullscreen={toggleFullscreen}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccessPage;
