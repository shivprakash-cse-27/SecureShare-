import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSearch,
  Lock,
  ArrowRight,
  ShieldCheck,
  Eye,
  Download,
  FileText,
  Sparkles,
  ExternalLink
} from 'lucide-react';

export const LookupPage = () => {
  const [fileInput, setFileInput] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Extract alphanumeric file ID if user pasted full URL or path
  const extractFileId = (input) => {
    if (!input) return '';
    const trimmed = input.trim();
    // If full URL e.g. http://localhost:5173/f/abc123xyz or /f/abc123xyz
    const match = trimmed.match(/\/f\/([a-zA-Z0-9_-]+)/);
    if (match) return match[1];
    // Otherwise sanitize alphanumeric
    return trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = extractFileId(fileInput);
    if (!id) {
      setError('Please enter a valid File ID or shareable link.');
      return;
    }
    setError('');
    navigate(`/f/${id}`);
  };

  const handleQuickAccess = (id) => {
    navigate(`/f/${id}`);
  };

  return (
    <div className="w-full max-w-xl mx-auto py-8 sm:py-16 px-4 sm:px-6 space-y-8 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-soft-lg space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-md shadow-indigo-500/10">
            <FileSearch className="w-7 h-7" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Access &amp; View Secure File
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Enter the 6-digit File ID or paste the shareable link to instantly view and download.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              6-Digit File ID or Share Link
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={fileInput}
                onChange={(e) => {
                  setFileInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. 123456 or /f/123456"
                className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none text-slate-900 dark:text-slate-100 placeholder-slate-400 font-mono tracking-wider transition-all"
                autoFocus
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-500 dark:text-rose-400 pt-1">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold text-sm shadow-md shadow-brand-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Access &amp; View File</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Sample / Test File Pill */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Quick Test File:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickAccess('987654')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              <span>test_custom_id.txt (ID: 987654)</span>
              <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
            </button>
          </div>
        </div>

        {/* Security Assurance */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500 pt-1">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Direct 6-Digit Access &bull; No password needed</span>
        </div>
      </div>
    </div>
  );
};

export default LookupPage;
