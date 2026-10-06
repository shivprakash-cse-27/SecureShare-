import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSearch,
  ArrowRight,
  ShieldCheck,
  FileText,
  ExternalLink,
  Link2
} from 'lucide-react';

export const LookupPage = () => {
  const [fileInput, setFileInput] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const extractFileId = (input) => {
    if (!input) return '';
    const trimmed = input.trim();
    const match = trimmed.match(/\/f\/([a-zA-Z0-9_-]+)/);
    if (match) return match[1];
    return trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = extractFileId(fileInput);
    if (!id) {
      setError('Please enter a valid 6-digit File ID or shareable link.');
      return;
    }
    setError('');
    navigate(`/f/${id}`);
  };

  const handleQuickAccess = (id) => {
    navigate(`/f/${id}`);
  };

  return (
    <div className="w-full max-w-xl mx-auto py-10 sm:py-16 px-4 sm:px-6 space-y-6 animate-in fade-in duration-200">
      <div className="bg-[var(--surface-dark)] border border-[var(--border-subtle)] rounded-3xl p-6 sm:p-10 shadow-xl space-y-6 transition-colors">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--accent-cta)] flex items-center justify-center shadow-sm">
            <FileSearch className="w-7 h-7 text-current" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
            Access &amp; View Secure File
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-sm mx-auto">
            Enter the 6-digit File ID or paste the shareable link to instantly view and download.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              6-Digit File ID or Share Link
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--accent-cta)]">
                <Link2 className="w-4 h-4 text-current" />
              </div>
              <input
                type="text"
                value={fileInput}
                onChange={(e) => {
                  setFileInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. 123456 or /f/123456"
                className="w-full pl-10 pr-4 py-3 text-sm bg-[var(--bg-primary)] border border-[var(--border-subtle)] focus:border-[var(--border-focus)] rounded-xl outline-none text-[var(--text-primary)] placeholder-[var(--text-muted)] font-mono tracking-wider transition-colors"
                autoFocus
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-[var(--error-color)] pt-1">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-xl font-extrabold text-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-theme-cta active:scale-[0.99]"
            style={{
              background: 'var(--cta-btn-bg)',
              color: 'var(--cta-btn-text)'
            }}
          >
            <span>Access &amp; View File</span>
            <ArrowRight className="w-4 h-4 text-current" />
          </button>
        </form>

        {/* Quick Sample / Test File Pill */}
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Quick Test File:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickAccess('987654')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-focus)] text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
              <span>test_custom_id.txt (ID: 987654)</span>
              <ExternalLink className="w-3 h-3 ml-0.5 opacity-60" />
            </button>
          </div>
        </div>

        {/* Security Assurance */}
        <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] pt-1">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-cta)]" />
          <span>Direct 6-Digit Access &bull; No password needed</span>
        </div>
      </div>
    </div>
  );
};

export default LookupPage;
