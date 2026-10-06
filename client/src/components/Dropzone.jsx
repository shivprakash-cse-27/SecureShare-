import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  FileCode,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  FileCheck,
  X,
  File,
  HardDrive,
  Presentation
} from 'lucide-react';
import { formatBytes } from '../utils/formatBytes';
import { getFileKind } from '../utils/getFileKind';

export const getFileIcon = (filename, mimeType, className = 'w-6 h-6') => {
  const { kind } = getFileKind(filename, mimeType);
  switch (kind) {
    case 'pdf':
      return <FileText className={`${className} text-rose-500`} />;
    case 'image':
      return <ImageIcon className={`${className} text-purple-500`} />;
    case 'video':
      return <Video className={`${className} text-pink-500`} />;
    case 'audio':
      return <Music className={`${className} text-amber-500`} />;
    case 'excel':
      return <FileSpreadsheet className={`${className} text-emerald-500`} />;
    case 'docx':
      return <FileText className={`${className} text-blue-500`} />;
    case 'text':
      return <FileCode className={`${className} text-cyan-500`} />;
    case 'pptx':
      return <Presentation className={`${className} text-orange-500`} />;
    default: {
      const ext = filename.split('.').pop().toLowerCase();
      if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        return <Archive className={`${className} text-amber-600`} />;
      }
      return <File className={`${className} text-slate-500`} />;
    }
  }
};

export const Dropzone = ({
  selectedFile,
  onFileSelect,
  onFileRemove,
  disabled = false,
  maxSizeMB = 50
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Hidden native input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleInputChange}
        disabled={disabled}
      />

      {!selectedFile ? (
        /* Empty Dropzone State */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all duration-200 select-none group ${
            isDragOver
              ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/20 shadow-glow scale-[1.01]'
              : 'border-slate-300 dark:border-slate-700 hover:border-brand-400 dark:hover:border-brand-500/70 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-900'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="flex flex-col items-center justify-center space-y-3">
            {/* Animated Cloud Icon */}
            <div
              className={`p-4 rounded-2xl transition-all duration-300 ${
                isDragOver
                  ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30 -translate-y-1'
                  : 'bg-brand-100/70 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 group-hover:scale-105 group-hover:bg-brand-500 group-hover:text-white'
              }`}
            >
              <UploadCloud className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <div className="space-y-1">
              <p className="text-base sm:text-lg font-semibold text-slate-800 dark:text-slate-100">
                Drag &amp; drop your file here
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">or</p>
            </div>

            <button
              type="button"
              disabled={disabled}
              className="px-5 py-2 text-sm font-medium text-brand-600 dark:text-brand-300 bg-white dark:bg-slate-800 border border-brand-200 dark:border-brand-800 rounded-xl shadow-xs group-hover:border-brand-300 hover:bg-brand-50 dark:hover:bg-brand-950/50 transition-colors pointer-events-none"
            >
              Browse Files
            </button>

            <p className="text-xs text-slate-400 dark:text-slate-500 pt-2 flex items-center gap-1.5 justify-center">
              <HardDrive className="w-3.5 h-3.5" />
              Maximum file size: {maxSizeMB} MB &bull; All file types supported
            </p>
          </div>
        </div>
      ) : (
        /* Selected File Card State */
        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-soft flex items-center justify-between gap-4 transition-all animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
              {getFileIcon(selectedFile.name, selectedFile.type, 'w-6 h-6')}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                {selectedFile.name}
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span>{formatBytes(selectedFile.size)}</span>
                <span>&bull;</span>
                <span className="uppercase tracking-wider font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                  {selectedFile.name.split('.').pop() || 'FILE'}
                </span>
                <span className="hidden sm:inline">&bull;</span>
                <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400 font-medium">
                  Ready to encrypt
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onFileRemove}
            disabled={disabled}
            className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors shrink-0 disabled:opacity-50"
            aria-label="Remove selected file"
            title="Remove file"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Dropzone;
