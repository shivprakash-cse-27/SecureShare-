import React, { useState, useEffect } from 'react';
import {
  Download,
  AlertCircle,
  FileQuestion,
  Music,
  ExternalLink,
  Code,
  Copy,
  Check,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { getFileKind } from '../utils/getFileKind';
import ExcelViewer from './ExcelViewer';
import DocxViewer from './DocxViewer';
import PptxViewer from './PptxViewer';
import Spinner from './Spinner';

export const FileViewer = ({
  file,
  streamUrl,
  downloadUrl,
  onSessionExpired,
  isFullscreen = false,
  onToggleFullscreen
}) => {
  const { originalName, mimeType, size } = file;
  const { kind, label } = getFileKind(originalName, mimeType);

  const [textContent, setTextContent] = useState('');
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState(null);
  const [copiedText, setCopiedText] = useState(false);

  // Load plain text files if kind is text
  useEffect(() => {
    if (kind === 'text') {
      let isMounted = true;
      setTextLoading(true);
      setTextError(null);

      fetch(streamUrl)
        .then((res) => {
          if (res.status === 401) {
            if (onSessionExpired) onSessionExpired();
            throw new Error('Session expired. Please unlock the file again.');
          }
          if (!res.ok) throw new Error(`HTTP error ${res.status}`);
          return res.text();
        })
        .then((txt) => {
          if (isMounted) setTextContent(txt);
        })
        .catch((err) => {
          if (isMounted) setTextError(err.message);
        })
        .finally(() => {
          if (isMounted) setTextLoading(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [kind, streamUrl, onSessionExpired]);

  const copyTextToClipboard = () => {
    if (!textContent) return;
    navigator.clipboard.writeText(textContent);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // 1. PDF Viewer
  if (kind === 'pdf') {
    return (
      <div className="w-full bg-slate-900 rounded-2xl overflow-hidden shadow-soft-lg border border-slate-200 dark:border-slate-800 flex flex-col">
        {/* PDF Helper Navigation Toolbar */}
        <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-rose-400">PDF Document</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400 truncate max-w-xs">{originalName}</span>
          </div>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 font-medium"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-brand-400" /> : <Maximize2 className="w-3.5 h-3.5 text-brand-400" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
            <a
              href={streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in New Tab</span>
            </a>
            <a
              href={downloadUrl}
              className="px-3 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors flex items-center gap-1 font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>
        </div>

        <iframe
          src={streamUrl}
          title={originalName}
          className={`w-full border-0 bg-white ${
            isFullscreen ? 'h-full min-h-[calc(100vh-120px)]' : 'h-[65vh] sm:h-[80vh]'
          }`}
        />
      </div>
    );
  }

  // 2. Image Viewer
  if (kind === 'image') {
    return (
      <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-soft overflow-hidden flex flex-col">
        <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
          <span className="font-semibold text-purple-400 truncate max-w-xs">{originalName}</span>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 font-medium"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-brand-400" /> : <Maximize2 className="w-3.5 h-3.5 text-brand-400" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
            <a
              href={downloadUrl}
              className="px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors flex items-center gap-1 font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>
        </div>
        <div className={`w-full flex items-center justify-center p-4 sm:p-8 bg-slate-100 dark:bg-slate-950/60 ${isFullscreen ? 'flex-1' : ''}`}>
          <img
            src={streamUrl}
            alt={originalName}
            className={`w-auto max-w-full object-contain rounded-xl shadow-lg transition-transform ${
              isFullscreen ? 'max-h-[calc(100vh-140px)]' : 'max-h-[75vh]'
            }`}
          />
        </div>
      </div>
    );
  }

  // 3. Video Player (Range request seekable)
  if (kind === 'video') {
    return (
      <div className="w-full bg-black rounded-2xl overflow-hidden shadow-soft-lg border border-slate-800 flex flex-col items-center justify-center">
        <div className="w-full bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
          <span className="font-semibold text-pink-400 truncate max-w-xs">{originalName}</span>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 font-medium"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-brand-400" /> : <Maximize2 className="w-3.5 h-3.5 text-brand-400" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
          </div>
        </div>
        <video
          controls
          playsInline
          className={`w-full aspect-video object-contain ${isFullscreen ? 'max-h-[calc(100vh-140px)]' : 'max-h-[80vh]'}`}
        >
          <source src={streamUrl} type={mimeType || 'video/mp4'} />
          Your browser does not support the video tag.
        </video>
      </div>
    );
  }

  // 4. Audio Player
  if (kind === 'audio') {
    return (
      <div className="w-full max-w-2xl mx-auto p-8 sm:p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-soft-lg space-y-6 text-center">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-500/10 text-amber-500 flex items-center justify-center shadow-inner">
          <Music className="w-10 h-10 animate-bounce duration-1000" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {originalName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Audio playback stream</p>
        </div>
        <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800">
          <audio controls className="w-full outline-none">
            <source src={streamUrl} type={mimeType || 'audio/mpeg'} />
            Your browser does not support the audio element.
          </audio>
        </div>
      </div>
    );
  }

  // 5. Excel / CSV Spreadsheet Viewer
  if (kind === 'excel') {
    return (
      <ExcelViewer
        src={streamUrl}
        filename={originalName}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />
    );
  }

  // 6. Word DOCX Document Viewer
  if (kind === 'docx') {
    return (
      <DocxViewer
        src={streamUrl}
        filename={originalName}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />
    );
  }

  // 7. Plain Text / Code Viewer
  if (kind === 'text') {
    if (textLoading) {
      return (
        <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Spinner size="lg" className="text-cyan-500" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Loading text content...</p>
        </div>
      );
    }

    if (textError) {
      return (
        <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h4 className="font-semibold text-slate-800 dark:text-slate-200">Unable to load text</h4>
          <p className="text-sm text-slate-500 dark:text-slate-400">{textError}</p>
        </div>
      );
    }

    return (
      <div className="bg-slate-900 text-slate-100 rounded-2xl overflow-hidden shadow-soft-lg border border-slate-800 flex flex-col">
        <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-2 font-mono">
            <Code className="w-4 h-4 text-cyan-400" />
            {originalName}
          </span>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-brand-400" /> : <Maximize2 className="w-3.5 h-3.5 text-brand-400" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
            <button
              onClick={copyTextToClipboard}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            >
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>
        <pre className={`p-5 font-mono text-xs sm:text-sm leading-relaxed overflow-auto text-slate-200 ${
          isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[70vh]'
        }`}>
          {textContent}
        </pre>
      </div>
    );
  }

  // 8. PowerPoint Presentation Viewer (PPTX / PPT)
  if (kind === 'pptx') {
    return (
      <PptxViewer
        src={streamUrl}
        filename={originalName}
        downloadUrl={downloadUrl}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />
    );
  }

  // 9. Unsupported preview fallback (Archives, ZIP, APK, Binaries, etc.)
  return (
    <div className="max-w-xl mx-auto p-8 sm:p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-soft-lg text-center space-y-6">
      <div className="w-20 h-20 mx-auto rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shadow-inner">
        <FileQuestion className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <div className="inline-block px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
          {label}
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Preview not available
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          This file type cannot be previewed in the browser, but you can download it securely.
        </p>
      </div>

      <div className="pt-2">
        <a
          href={downloadUrl}
          className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md shadow-brand-500/25 active:scale-95 transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Download File</span>
        </a>
      </div>
    </div>
  );
};

export default FileViewer;
