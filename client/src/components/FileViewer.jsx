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
  const { originalName, mimeType } = file;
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
            throw new Error('Session expired. Please access the file again.');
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
      <div className="w-full bg-[#1F150C] rounded-2xl overflow-hidden border border-[#412D15] flex flex-col">
        {/* PDF Navigation Toolbar */}
        <div className="bg-[#000000] px-4 py-2.5 border-b border-[#412D15] flex items-center justify-between text-xs text-[#E1DCC9]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#FF0000]">PDF Document</span>
            <span className="text-[#412D15]">•</span>
            <span className="text-[#E1DCC9]/70 truncate max-w-xs">{originalName}</span>
          </div>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] transition-colors flex items-center gap-1 font-medium cursor-pointer"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#FF0000]" /> : <Maximize2 className="w-3.5 h-3.5 text-[#BC0202]" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
            <a
              href={streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] transition-colors flex items-center gap-1 font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in New Tab</span>
            </a>
            <a
              href={downloadUrl}
              className="px-3 py-1 rounded-lg bg-[#FF0000] hover:bg-[#BC0202] text-white transition-colors flex items-center gap-1 font-semibold"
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
      <div className="w-full bg-[#1F150C] rounded-2xl border border-[#412D15] overflow-hidden flex flex-col">
        <div className="bg-[#000000] px-4 py-2 border-b border-[#412D15] flex items-center justify-between text-xs text-[#E1DCC9]">
          <span className="font-semibold text-[#E1DCC9] truncate max-w-xs">{originalName}</span>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] transition-colors flex items-center gap-1 font-medium cursor-pointer"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#FF0000]" /> : <Maximize2 className="w-3.5 h-3.5 text-[#BC0202]" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
            <a
              href={downloadUrl}
              className="px-2.5 py-1 rounded-lg bg-[#FF0000] hover:bg-[#BC0202] text-white transition-colors flex items-center gap-1 font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>
        </div>
        <div className={`w-full flex items-center justify-center p-4 sm:p-8 bg-[#000000] ${isFullscreen ? 'flex-1' : ''}`}>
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

  // 3. Video Player
  if (kind === 'video') {
    return (
      <div className="w-full bg-[#000000] rounded-2xl overflow-hidden border border-[#412D15] flex flex-col items-center justify-center">
        <div className="w-full bg-[#000000] px-4 py-2 border-b border-[#412D15] flex items-center justify-between text-xs text-[#E1DCC9]">
          <span className="font-semibold text-[#BC0202] truncate max-w-xs">{originalName}</span>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded-lg bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] transition-colors flex items-center gap-1 font-medium cursor-pointer"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#FF0000]" /> : <Maximize2 className="w-3.5 h-3.5 text-[#BC0202]" />}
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
      <div className="w-full max-w-2xl mx-auto p-8 sm:p-12 bg-[#1F150C] rounded-2xl border border-[#412D15] space-y-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#000000] border border-[#830000] text-[#BC0202] flex items-center justify-center">
          <Music className="w-8 h-8 animate-bounce duration-1000" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-[#E1DCC9] truncate">
            {originalName}
          </h3>
          <p className="text-xs text-[#E1DCC9]/60">Audio playback stream</p>
        </div>
        <div className="p-3 bg-[#000000] rounded-xl border border-[#412D15]">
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
        <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-[#1F150C] rounded-2xl border border-[#412D15]">
          <Spinner size="lg" className="text-[#FF0000]" />
          <p className="text-xs sm:text-sm font-medium text-[#E1DCC9]/70">Loading text content...</p>
        </div>
      );
    }

    if (textError) {
      return (
        <div className="p-8 text-center bg-[#1F150C] rounded-2xl border border-[#830000] space-y-3">
          <AlertCircle className="w-10 h-10 text-[#FF0000] mx-auto" />
          <h4 className="font-bold text-[#E1DCC9]">Unable to load text</h4>
          <p className="text-xs sm:text-sm text-[#E1DCC9]/70">{textError}</p>
        </div>
      );
    }

    return (
      <div className="bg-[#1F150C] text-[#E1DCC9] rounded-2xl overflow-hidden border border-[#412D15] flex flex-col">
        <div className="px-4 py-2.5 bg-[#000000] border-b border-[#412D15] flex items-center justify-between text-xs text-[#E1DCC9]/70">
          <span className="flex items-center gap-2 font-mono text-[#E1DCC9]">
            <Code className="w-4 h-4 text-[#BC0202]" />
            {originalName}
          </span>
          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="px-2.5 py-1 rounded bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] transition-colors flex items-center gap-1 cursor-pointer"
                title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#FF0000]" /> : <Maximize2 className="w-3.5 h-3.5 text-[#BC0202]" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
              </button>
            )}
            <button
              onClick={copyTextToClipboard}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] transition-colors cursor-pointer"
            >
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#FF0000]" />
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
        <pre className={`p-5 font-mono text-xs sm:text-sm leading-relaxed overflow-auto text-[#E1DCC9] bg-[#000000] ${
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

  // 9. Unsupported preview fallback
  return (
    <div className="max-w-xl mx-auto p-8 sm:p-12 bg-[#1F150C] rounded-2xl border border-[#412D15] text-center space-y-6">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-[#000000] border border-[#830000] text-[#BC0202] flex items-center justify-center">
        <FileQuestion className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <div className="inline-block px-3 py-1 bg-[#000000] rounded-full text-xs font-semibold text-[#E1DCC9]/70 border border-[#412D15] uppercase tracking-wider font-mono">
          {label}
        </div>
        <h3 className="text-lg sm:text-xl font-bold text-[#E1DCC9]">
          Preview not available
        </h3>
        <p className="text-xs sm:text-sm text-[#E1DCC9]/60 max-w-md mx-auto">
          This file type cannot be previewed in the browser, but you can download it securely.
        </p>
      </div>

      <div className="pt-2">
        <a
          href={downloadUrl}
          className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3 rounded-xl bg-[#FF0000] hover:bg-[#BC0202] text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Download File</span>
        </a>
      </div>
    </div>
  );
};

export default FileViewer;
