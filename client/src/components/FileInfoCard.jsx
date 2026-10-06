import React from 'react';
import { Lock, Calendar, Clock, HardDrive, FileBadge, ShieldAlert } from 'lucide-react';
import { formatBytes } from '../utils/formatBytes';
import { getFileKind } from '../utils/getFileKind';
import { getFileIcon } from './Dropzone';

export const FileInfoCard = ({ fileInfo }) => {
  if (!fileInfo) return null;

  const { originalName, size, mimeType, createdAt, expiresAt } = fileInfo;
  const { label } = getFileKind(originalName, mimeType);

  const formattedCreated = createdAt
    ? new Date(createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : 'Recently';

  const formattedExpires = expiresAt
    ? new Date(expiresAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'In 7 days';

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-soft-lg space-y-6">
      {/* File Header Row */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4">
        {/* Large Centered File Icon with 6-digit access badge */}
        <div className="relative shrink-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center shadow-inner">
            {getFileIcon(originalName, mimeType, 'w-9 h-9 sm:w-11 sm:h-11')}
          </div>
          <div className="absolute -bottom-1 -right-1 p-1.5 rounded-xl bg-brand-600 text-white shadow-md">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>

        {/* File Name & Headline */}
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800/60 mb-1">
            <Sparkles className="w-3 h-3 text-brand-500" />
            <span>6-Digit Instant Access</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 break-words line-clamp-2">
            {originalName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Directly view in browser or download securely using the 6-digit File ID.
          </p>
        </div>
      </div>

      {/* Metadata Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            <HardDrive className="w-3.5 h-3.5 text-slate-400" />
            <span>File Size</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 font-mono">
            {formatBytes(size)}
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            <FileBadge className="w-3.5 h-3.5 text-slate-400" />
            <span>Format</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
            {label}
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Uploaded</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
            {formattedCreated}
          </p>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Expires</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
            {formattedExpires}
          </p>
        </div>
      </div>
    </div>
  );
};

export default FileInfoCard;
