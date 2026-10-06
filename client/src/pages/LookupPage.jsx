import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSearch,
  ArrowRight,
  ShieldCheck,
  FileText,
  ExternalLink,
  Hash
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
      <div className="bg-[#1F150C] border border-[#412D15] rounded-2xl p-6 sm:p-10 shadow-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#000000] border border-[#830000] text-[#FF0000] flex items-center justify-center shadow-sm">
            <FileSearch className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#E1DCC9]">
            Access &amp; View Secure File
          </h1>
          <p className="text-xs sm:text-sm text-[#E1DCC9]/70 max-w-sm mx-auto">
            Enter the 6-digit File ID or paste the shareable link to instantly view and download.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#E1DCC9]/70">
              6-Digit File ID or Share Link
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E1DCC9]/40">
                <Hash className="w-4 h-4 text-[#BC0202]" />
              </div>
              <input
                type="text"
                value={fileInput}
                onChange={(e) => {
                  setFileInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. 123456 or /f/123456"
                className="w-full pl-10 pr-4 py-3 text-sm bg-[#000000] border border-[#412D15] rounded-xl focus:border-[#FF0000] outline-none text-[#E1DCC9] placeholder-[#E1DCC9]/30 font-mono tracking-wider transition-colors"
                autoFocus
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#FF0000] pt-1">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-xl bg-[#FF0000] hover:bg-[#BC0202] active:bg-[#830000] text-white font-bold text-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <span>Access &amp; View File</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Sample / Test File Pill */}
        <div className="pt-2 border-t border-[#412D15] space-y-2">
          <span className="text-[11px] font-semibold text-[#E1DCC9]/50 uppercase tracking-wider">
            Quick Test File:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickAccess('987654')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#000000] hover:bg-[#412D15] text-[#E1DCC9] border border-[#412D15] hover:border-[#830000] text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#BC0202]" />
              <span>test_custom_id.txt (ID: 987654)</span>
              <ExternalLink className="w-3 h-3 ml-0.5 opacity-60" />
            </button>
          </div>
        </div>

        {/* Security Assurance */}
        <div className="flex items-center justify-center gap-2 text-xs text-[#E1DCC9]/60 pt-1">
          <ShieldCheck className="w-4 h-4 text-[#BC0202]" />
          <span>Direct 6-Digit Access &bull; No password needed</span>
        </div>
      </div>
    </div>
  );
};

export default LookupPage;
