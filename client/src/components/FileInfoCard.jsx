import React from 'react';
import { Calendar, Clock, HardDrive, FileBadge, Link2 } from 'lucide-react';
import { formatBytes } from '../utils/formatBytes';
import { getFileKind } from '../utils/getFileKind';
import { getFileIcon } from './Dropzone';

export const FileInfoCard = ({ fileInfo }) => {
  if (!fileInfo) return null;

  const { originalName, size, mimeType, createdAt, expiresAt, fileId } = fileInfo;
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
    <div className="w-full bg-[var(--surface-dark)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-6 transition-colors">
      {/* File Header Row */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4">
        {/* Large Centered File Icon */}
        <div className="relative shrink-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--accent-cta)] flex items-center justify-center">
            {getFileIcon(originalName, mimeType, 'w-8 h-8 sm:w-10 sm:h-10 text-current')}
          </div>
        </div>

        {/* File Name & Headline */}
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold bg-[var(--bg-primary)] text-[var(--accent-cta)] border border-[var(--border-subtle)] mb-1 font-mono">
            <Link2 className="w-3 h-3 text-current" />
            <span>File ID: {fileId}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] break-words line-clamp-2">
            {originalName}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Directly view in browser or download securely using the 6-digit File ID.
          </p>
        </div>
      </div>

      {/* Metadata Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        <div className="p-3 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
            <HardDrive className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
            <span>File Size</span>
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)] font-mono">
            {formatBytes(size)}
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
            <FileBadge className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
            <span>Format</span>
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {label}
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
            <span>Uploaded</span>
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {formattedCreated}
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
            <span>Expires</span>
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {formattedExpires}
          </p>
        </div>
      </div>
    </div>
  );
};

export default FileInfoCard;
