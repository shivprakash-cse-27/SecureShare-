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
  Lock,
  FolderOpen,
  Presentation
} from 'lucide-react';
import { formatBytes } from '../utils/formatBytes';
import { getFileKind } from '../utils/getFileKind';
import { useBrandTheme } from '../context/ThemeContext';

export const getFileIcon = (filename, mimeType, className = 'w-6 h-6') => {
  const { kind } = getFileKind(filename, mimeType);
  switch (kind) {
    case 'pdf':
      return <FileText className={`${className} text-red-500`} />;
    case 'image':
      return <ImageIcon className={`${className} text-purple-400`} />;
    case 'video':
      return <Video className={`${className} text-pink-500`} />;
    case 'audio':
      return <Music className={`${className} text-amber-400`} />;
    case 'excel':
      return <FileSpreadsheet className={`${className} text-emerald-400`} />;
    case 'docx':
      return <FileText className={`${className} text-blue-400`} />;
    case 'text':
      return <FileCode className={`${className} text-cyan-400`} />;
    case 'pptx':
      return <Presentation className={`${className} text-orange-400`} />;
    default: {
      const ext = filename.split('.').pop().toLowerCase();
      if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        return <Archive className={`${className} text-amber-500`} />;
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
  const { theme } = useBrandTheme();
  const isCrimson = theme === 'crimson';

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

  const supportedChips = ['PDF', 'DOC', 'DOCX', 'XLS', 'XLSX', 'PPT', 'JPG', 'PNG', 'MP4', 'ZIP', 'and more...'];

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
        /* Empty Dropzone State dynamically adapting to Crimson and Bronze */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 select-none group bg-[#1F150C] ${
            isDragOver
              ? isCrimson
                ? 'border-[#FF0000] shadow-lg shadow-[#FF0000]/20 scale-[1.01]'
                : 'border-[#E1DCC9] shadow-warm-glow scale-[1.01]'
              : isCrimson
                ? 'border-[#830000]/70 hover:border-[#FF0000]'
                : 'border-[#412D15] hover:border-[#E1DCC9]/60'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="flex flex-col items-center justify-center space-y-3.5">
            {/* Circular Cloud Upload Icon */}
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${
                isDragOver
                  ? isCrimson
                    ? 'bg-[#FF0000] text-white scale-110 shadow-md shadow-[#FF0000]/40'
                    : 'bg-[#E1DCC9] text-[#1F150C] scale-110 shadow-md'
                  : isCrimson
                    ? 'bg-[#830000]/30 text-[#FF0000] border border-[#830000]/60 group-hover:bg-[#FF0000] group-hover:text-white'
                    : 'bg-[#412D15] text-[#E1DCC9] group-hover:bg-[#E1DCC9] group-hover:text-[#1F150C]'
              }`}
            >
              <UploadCloud className="w-7 h-7" />
            </div>

            <div className="space-y-0.5">
              <p className="text-base sm:text-lg font-bold text-[#E1DCC9]">
                Drag &amp; drop your file here
              </p>
              <p className="text-xs text-[#E1DCC9]/50">or</p>
            </div>

            {/* Pill Browse Files Button matching either Crimson or Bronze screenshot */}
            <button
              type="button"
              disabled={disabled}
              className={`px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 pointer-events-none transition-all shadow-md ${
                isCrimson
                  ? 'bg-gradient-to-r from-[#FF0000] to-[#BC0202] text-white shadow-[#FF0000]/25'
                  : 'bg-gradient-to-r from-[#E1DCC9] to-[#C9BF9E] text-[#1F150C] group-hover:from-white group-hover:to-[#E1DCC9]'
              }`}
            >
              <FolderOpen className={`w-4 h-4 ${isCrimson ? 'text-white' : 'text-[#1F150C]'}`} />
              <span>Browse Files</span>
            </button>

            {/* Supported file type chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 max-w-lg">
              {supportedChips.map((chip) => (
                <span
                  key={chip}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-[#000000]/60 text-[#E1DCC9]/70 border border-[#412D15]"
                >
                  {chip}
                </span>
              ))}
            </div>

            <p className="text-xs text-[#E1DCC9]/60 pt-2 flex items-center gap-1.5 justify-center">
              <Lock className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]/70'}`} />
              <span>Maximum file size: {maxSizeMB} MB &bull; All file types supported</span>
            </p>
          </div>
        </div>
      ) : (
        /* Selected File Card State */
        <div className={`p-4 sm:p-5 bg-[#1F150C] border rounded-2xl flex items-center justify-between gap-4 transition-all animate-in fade-in duration-200 ${
          isCrimson ? 'border-[#830000]' : 'border-[#412D15]'
        }`}>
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
                <span className="uppercase tracking-wider text-[11px] bg-[#000000] text-[#E1DCC9] px-2 py-0.5 rounded border border-[#412D15]">
                  {selectedFile.name.split('.').pop() || 'FILE'}
                </span>
                <span className="hidden sm:inline">&bull;</span>
                <span className={`hidden sm:inline font-sans font-semibold ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`}>
                  Ready to upload
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onFileRemove}
            disabled={disabled}
            className="p-2 text-[#E1DCC9]/60 hover:text-white hover:bg-[#412D15] rounded-xl transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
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
