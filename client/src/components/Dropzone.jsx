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
      return <FileText className={`${className} text-[#BC0202]`} />;
    case 'image':
      return <ImageIcon className={`${className} text-[#E1DCC9]`} />;
    case 'video':
      return <Video className={`${className} text-[#BC0202]`} />;
    case 'audio':
      return <Music className={`${className} text-[#E1DCC9]`} />;
    case 'excel':
      return <FileSpreadsheet className={`${className} text-[#BC0202]`} />;
    case 'docx':
      return <FileText className={`${className} text-[#E1DCC9]`} />;
    case 'text':
      return <FileCode className={`${className} text-[#BC0202]`} />;
    case 'pptx':
      return <Presentation className={`${className} text-[#E1DCC9]`} />;
    default: {
      const ext = filename.split('.').pop().toLowerCase();
      if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        return <Archive className={`${className} text-[#BC0202]`} />;
      }
      return <File className={`${className} text-[#E1DCC9]/70`} />;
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

  const supportedChips = ['PDF', 'PPTX', 'DOCX', 'XLSX', 'IMAGES', 'VIDEOS', 'ZIP', 'ALL'];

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
          className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 select-none group ${
            isDragOver
              ? 'border-[#FF0000] bg-[#1F150C] shadow-lg shadow-[#FF0000]/15 scale-[1.01]'
              : 'border-[#830000]/60 hover:border-[#FF0000] bg-[#1F150C] hover:bg-[#1F150C]/90'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="flex flex-col items-center justify-center space-y-4">
            {/* Upload Icon */}
            <div
              className={`p-4 rounded-2xl transition-all duration-200 ${
                isDragOver
                  ? 'bg-[#FF0000] text-white shadow-md shadow-[#FF0000]/30 -translate-y-1'
                  : 'bg-[#412D15] text-[#E1DCC9] group-hover:bg-[#830000] group-hover:text-white'
              }`}
            >
              <UploadCloud className="w-9 h-9 sm:w-11 sm:h-11" />
            </div>

            <div className="space-y-1">
              <p className="text-base sm:text-lg font-bold text-[#E1DCC9]">
                Drag &amp; drop your file here
              </p>
              <p className="text-xs uppercase tracking-wider text-[#E1DCC9]/50 font-medium">or</p>
            </div>

            {/* Browse Files Button */}
            <button
              type="button"
              disabled={disabled}
              className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#FF0000] hover:bg-[#BC0202] active:bg-[#830000] rounded-xl transition-all duration-150 shadow-sm pointer-events-none"
            >
              Browse Files
            </button>

            {/* Supported file type chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 max-w-md">
              {supportedChips.map((chip) => (
                <span
                  key={chip}
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[#000000]/60 text-[#E1DCC9]/70 border border-[#412D15]"
                >
                  {chip}
                </span>
              ))}
            </div>

            <p className="text-xs text-[#E1DCC9]/60 pt-2 flex items-center gap-1.5 justify-center">
              <HardDrive className="w-3.5 h-3.5 text-[#BC0202]" />
              <span>Maximum file size: {maxSizeMB} MB &bull; All file types supported</span>
            </p>
          </div>
        </div>
      ) : (
        /* Selected File Card State */
        <div className="p-4 sm:p-5 bg-[#1F150C] border border-[#412D15] rounded-2xl flex items-center justify-between gap-4 transition-all animate-in fade-in duration-200">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-3 rounded-xl bg-[#000000] border border-[#412D15] shrink-0">
              {getFileIcon(selectedFile.name, selectedFile.type, 'w-6 h-6')}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-[#E1DCC9] truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                {selectedFile.name}
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-[#E1DCC9]/60 font-mono">
                <span>{formatBytes(selectedFile.size)}</span>
                <span>&bull;</span>
                <span className="uppercase tracking-wider text-[11px] bg-[#000000] text-[#E1DCC9] px-1.5 py-0.5 rounded border border-[#412D15]">
                  {selectedFile.name.split('.').pop() || 'FILE'}
                </span>
                <span className="hidden sm:inline">&bull;</span>
                <span className="hidden sm:inline text-[#FF0000] font-sans font-semibold">
                  Ready to upload
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onFileRemove}
            disabled={disabled}
            className="p-2 text-[#E1DCC9]/60 hover:text-white hover:bg-[#830000] rounded-xl transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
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
