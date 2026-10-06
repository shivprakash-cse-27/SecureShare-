import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, Clock, ArrowRight, ShieldCheck, Share2 } from 'lucide-react';
import { formatBytes } from '../utils/formatBytes';

export const CopyLinkBox = ({
  fileData,
  onReset,
  onShowToast
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Build absolute link
  const fullShareUrl = `${window.location.origin}${fileData.link || `/f/${fileData.fileId}`}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(fileData.fileId);
      setCopiedCode(true);
      if (onShowToast) {
        onShowToast(`6-Digit File ID (${fileData.fileId}) copied to clipboard!`, 'success');
      }
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setCopiedCode(true);
      if (onShowToast) onShowToast('Code copied!', 'success');
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopied(true);
      if (onShowToast) {
        onShowToast('Shareable link copied to clipboard!', 'success');
      }
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy
      const input = document.getElementById('share-url-input');
      if (input) {
        input.select();
        document.execCommand('copy');
        setCopied(true);
        if (onShowToast) onShowToast('Copied!', 'success');
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  const formattedExpiry = fileData.expiresAt
    ? new Date(fileData.expiresAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : '7 days from now';

  return (
    <div className="p-6 sm:p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-soft-lg space-y-6 animate-in fade-in zoom-in-95 duration-300">
      {/* Success Badge & Heading */}
      <div className="text-center space-y-2">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/10">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          File uploaded successfully!
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Your file is ready to share. Share the 6-digit code or link below (no password needed).
        </p>
      </div>

      {/* 6-Digit File ID Card (User's custom or generated 6-digit ID) */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-brand-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/80 rounded-2xl border border-brand-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            6-Digit File ID / Share Code
          </span>
          <div className="font-mono text-2xl font-black text-slate-900 dark:text-white tracking-widest mt-0.5">
            {fileData.fileId}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Recipient can enter this 6-digit code on "View File" to view &amp; download.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs shrink-0 cursor-pointer"
        >
          {copiedCode ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span>Copied Code!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-brand-500" />
              <span>Copy 6-Digit Code</span>
            </>
          )}
        </button>
      </div>

      {/* File summary capsule */}
      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
        <span className="font-medium text-slate-900 dark:text-slate-200 truncate max-w-[200px] sm:max-w-xs">
          {fileData.originalName}
        </span>
        <span className="font-mono bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800 shrink-0">
          {formatBytes(fileData.size)}
        </span>
      </div>

      {/* Shareable URL Box */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Shareable Link
        </label>
        <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
          <div className="relative flex-1">
            <input
              id="share-url-input"
              type="text"
              readOnly
              value={fullShareUrl}
              className="w-full pl-3.5 pr-4 py-3 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 select-all outline-none focus:border-brand-500 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`px-5 py-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all duration-200 shrink-0 ${
              copied
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                : 'bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/25 active:scale-95'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Security & Expiration Info Note */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
        <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800">
          <Clock className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            Expires on: <strong className="text-slate-700 dark:text-slate-300">{formattedExpiry}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800">
          <ShieldCheck className="w-4 h-4 text-brand-500 shrink-0" />
          <span>Direct 6-Digit Access &bull; No password needed</span>
        </div>
      </div>

      {/* Action to upload another file */}
      <div className="pt-2 flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onReset}
          className="w-full py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-colors text-center"
        >
          Upload Another File
        </button>
        <a
          href={fileData.link || `/f/${fileData.fileId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 font-semibold text-sm transition-colors flex items-center justify-center gap-2 text-center"
        >
          <span>Open Link in New Tab</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default CopyLinkBox;
