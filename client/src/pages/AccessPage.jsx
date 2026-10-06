import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Download,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  Link2
} from 'lucide-react';

import { useBrandTheme } from '../context/ThemeContext';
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
  const { theme } = useBrandTheme();
  const isCrimson = theme === 'crimson';

  const [loadingInfo, setLoadingInfo] = useState(true);
  const [fileInfo, setFileInfo] = useState(null);
  const [notFoundOrExpired, setNotFoundOrExpired] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [viewMode, setViewMode] = useState('preview');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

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

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      showToast('Share link copied to clipboard!', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (loadingInfo) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-4">
        <Spinner size="xl" className={isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'} />
        <p className="text-xs sm:text-sm font-semibold text-[#E1DCC9]/70 font-mono">
          Loading file via 6-digit ID...
        </p>
      </div>
    );
  }

  if (notFoundOrExpired || !fileInfo) {
    return (
      <div className="max-w-lg mx-auto py-12 px-4 text-center space-y-6 animate-in fade-in duration-200">
        <div className={`w-16 h-16 mx-auto rounded-2xl bg-[#1F150C] border flex items-center justify-center shadow-md ${
          isCrimson ? 'border-[#830000] text-[#FF0000]' : 'border-[#412D15] text-[#E1DCC9]'
        }`}>
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#E1DCC9]">
            File Not Found or Expired
          </h2>
          <p className="text-xs sm:text-sm text-[#E1DCC9]/70 leading-relaxed max-w-sm mx-auto">
            {errorMessage || 'This file link is invalid, has expired, or was removed.'}
          </p>
        </div>
        <div className="pt-2">
          <Link
            to="/"
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm ${
              isCrimson
                ? 'bg-gradient-to-r from-[#FF0000] to-[#BC0202] text-white shadow-[#FF0000]/25'
                : 'bg-gradient-to-r from-[#E1DCC9] to-[#C9BF9E] text-[#1F150C]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Upload a New File</span>
          </Link>
        </div>
      </div>
    );
  }

  const currentFile = fileInfo;
  const { originalName, mimeType, size } = currentFile;
  const { label } = getFileKind(originalName, mimeType);

  const streamUrl = getStreamUrl(fileId);
  const downloadUrl = getDownloadUrl(fileId);

  return (
    <div className="w-full max-w-5xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-6 animate-in fade-in duration-200">
      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Top File Dashboard Bar */}
      <div className={`bg-[#1F150C] border rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
        isCrimson ? 'border-[#830000]/70' : 'border-[#412D15]'
      }`}>
        {/* File identity */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-3 rounded-xl bg-[#000000] border border-[#412D15] shrink-0">
            {getFileIcon(originalName, mimeType, 'w-6 h-6 sm:w-7 sm:h-7')}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-[#E1DCC9] truncate">
                {originalName}
              </h1>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#000000] border ${
                isCrimson ? 'border-[#830000] text-[#FF0000]' : 'border-[#412D15] text-[#E1DCC9]'
              }`}>
                <Link2 className="w-3 h-3" /> {fileId}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#E1DCC9]/60 font-mono mt-0.5">
              <span>{formatBytes(size)}</span>
              <span>&bull;</span>
              <span>{label}</span>
              <span>&bull;</span>
              <span className={`flex items-center gap-1 font-sans font-semibold ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`}>
                <CheckCircle2 className="w-3 h-3" /> Ready
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'preview' ? 'details' : 'preview')}
            className="px-3.5 py-2 rounded-xl border border-[#412D15] bg-[#000000] hover:bg-[#412D15] text-[#E1DCC9] font-semibold text-xs transition-colors cursor-pointer"
          >
            {viewMode === 'preview' ? 'File Details' : 'View File'}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3.5 py-2 rounded-xl border border-[#412D15] bg-[#000000] hover:bg-[#412D15] text-[#E1DCC9] font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Copy share link"
          >
            {copiedLink ? (
              <>
                <Check className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-3.5 py-2 rounded-xl border border-[#412D15] bg-[#000000] hover:bg-[#412D15] text-[#E1DCC9] font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                <span>Exit Full Size</span>
              </>
            ) : (
              <>
                <Maximize2 className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
                <span>Full Size</span>
              </>
            )}
          </button>

          {/* Download Button */}
          <a
            href={downloadUrl}
            download={originalName}
            className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm ${
              isCrimson
                ? 'bg-gradient-to-r from-[#FF0000] to-[#BC0202] text-white shadow-[#FF0000]/25'
                : 'bg-gradient-to-r from-[#E1DCC9] to-[#C9BF9E] hover:from-white hover:to-[#E1DCC9] text-[#1F150C]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {/* Main Content Area */}
      <div
        id="viewer-root-container"
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-[#000000] p-3 sm:p-5 flex flex-col h-screen w-screen overflow-hidden'
            : 'w-full'
        }
      >
        {/* Fullscreen Floating Bar */}
        {isFullscreen && (
          <div className={`bg-[#1F150C] border rounded-xl px-4 py-2.5 mb-3 flex items-center justify-between text-xs text-[#E1DCC9] shrink-0 ${
            isCrimson ? 'border-[#830000]/70' : 'border-[#412D15]'
          }`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1 rounded bg-[#000000] border border-[#412D15]">
                {getFileIcon(originalName, mimeType, 'w-4 h-4')}
              </div>
              <span className="font-bold truncate max-w-xs sm:max-w-md">{originalName}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono border hidden sm:inline ${
                isCrimson ? 'border-[#830000] text-[#FF0000]' : 'border-[#412D15] text-[#E1DCC9]'
              }`}>
                ID: {fileId}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-3 py-1.5 rounded-lg bg-[#000000] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] flex items-center gap-1.5 font-semibold transition-colors cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Full Size</span>
              </button>
              <a
                href={downloadUrl}
                download={originalName}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5 ${
                  isCrimson
                    ? 'bg-gradient-to-r from-[#FF0000] to-[#BC0202] text-white'
                    : 'bg-gradient-to-r from-[#E1DCC9] to-[#C9BF9E] text-[#1F150C]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>
        )}

        <div className={isFullscreen ? 'flex-1 overflow-auto rounded-xl flex flex-col min-h-0' : 'w-full'}>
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
  );
};

export default AccessPage;
