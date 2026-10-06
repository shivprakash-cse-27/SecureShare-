import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, Clock, ArrowRight, ShieldCheck, Hash } from 'lucide-react';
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
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(true);
      if (onShowToast) onShowToast('Code copied!', 'success');
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopied(true);
      if (onShowToast) {
        onShowToast('Shareable link copied to clipboard!', 'success');
      }
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy
      const input = document.getElementById('share-url-input');
      if (input) {
        input.select();
        document.execCommand('copy');
        setCopied(true);
        if (onShowToast) onShowToast('Copied!', 'success');
        setTimeout(() => setCopied(false), 2000);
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
    <div className="p-6 sm:p-8 bg-[#1F150C] border border-[#412D15] rounded-2xl shadow-xl space-y-6 animate-in fade-in duration-200">
      {/* Success Badge & Heading */}
      <div className="text-center space-y-2">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#000000] border border-[#830000] text-[#FF0000] flex items-center justify-center shadow-sm">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#E1DCC9]">
          File Uploaded Successfully!
        </h2>
        <p className="text-xs sm:text-sm text-[#E1DCC9]/70 max-w-md mx-auto">
          Your file is ready to share. Anyone with the 6-digit code or link can view and download instantly.
        </p>
      </div>

      {/* Prominent 6-Digit File ID Section */}
      <div className="p-4 sm:p-5 bg-[#000000] rounded-xl border border-[#830000] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF0000] flex items-center gap-1.5">
            <Hash className="w-3.5 h-3.5" />
            6-Digit File ID
          </span>
          <div className="font-mono text-3xl font-black text-white tracking-widest mt-1">
            {fileData.fileId}
          </div>
          <p className="text-[11px] text-[#E1DCC9]/60 mt-0.5">
            Recipient can enter this 6-digit code on the "View File" page.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="px-4 py-2.5 rounded-xl bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
        >
          {copiedCode ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#FF0000]" />
              <span className="text-white">Copied Code!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#BC0202]" />
              <span>Copy 6-Digit Code</span>
            </>
          )}
        </button>
      </div>

      {/* File Summary Capsule */}
      <div className="p-3 bg-[#000000] rounded-xl border border-[#412D15] flex items-center justify-between text-xs text-[#E1DCC9]/70">
        <span className="font-medium text-[#E1DCC9] truncate max-w-[200px] sm:max-w-xs">
          {fileData.originalName}
        </span>
        <span className="font-mono bg-[#1F150C] px-2 py-0.5 rounded border border-[#412D15] shrink-0 text-[#E1DCC9]">
          {formatBytes(fileData.size)}
        </span>
      </div>

      {/* Shareable Link Box */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#E1DCC9]/70">
          Shareable Link
        </label>
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <div className="relative flex-1">
            <input
              id="share-url-input"
              type="text"
              readOnly
              value={fullShareUrl}
              className="w-full px-3.5 py-3 text-xs sm:text-sm font-mono bg-[#000000] border border-[#412D15] rounded-xl text-[#E1DCC9] select-all outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="px-5 py-3 text-xs sm:text-sm font-semibold rounded-xl bg-[#FF0000] hover:bg-[#BC0202] active:bg-[#830000] text-white flex items-center justify-center gap-2 transition-all duration-150 shrink-0 cursor-pointer"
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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#E1DCC9]/70 pt-1">
        <div className="flex items-center gap-2 p-3 bg-[#000000] rounded-xl border border-[#412D15]">
          <Clock className="w-4 h-4 text-[#BC0202] shrink-0" />
          <span>
            Expires: <strong className="text-[#E1DCC9]">{formattedExpiry}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 p-3 bg-[#000000] rounded-xl border border-[#412D15]">
          <ShieldCheck className="w-4 h-4 text-[#BC0202] shrink-0" />
          <span>Direct Access &bull; No password required</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-2 flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onReset}
          className="w-full py-3 px-4 rounded-xl border border-[#412D15] bg-[#1F150C] hover:bg-[#412D15] text-[#E1DCC9] font-semibold text-xs sm:text-sm transition-colors text-center cursor-pointer"
        >
          Upload Another File
        </button>
        <a
          href={fileData.link || `/f/${fileData.fileId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3 px-4 rounded-xl bg-[#FF0000] hover:bg-[#BC0202] text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 text-center"
        >
          <span>Open Link in New Tab</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default CopyLinkBox;
