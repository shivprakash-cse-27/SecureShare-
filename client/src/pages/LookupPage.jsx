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
import { useBrandTheme } from '../context/ThemeContext';

export const LookupPage = () => {
  const { theme } = useBrandTheme();
  const isCrimson = theme === 'crimson';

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
      <div className={`bg-[#1F150C] border rounded-3xl p-6 sm:p-10 shadow-xl space-y-6 transition-colors ${
        isCrimson ? 'border-[#830000]/70' : 'border-[#412D15]'
      }`}>
        {/* Header */}
        <div className="text-center space-y-2">
          <div className={`w-14 h-14 mx-auto rounded-2xl bg-[#000000] border flex items-center justify-center shadow-sm ${
            isCrimson ? 'border-[#830000] text-[#FF0000]' : 'border-[#412D15] text-[#E1DCC9]'
          }`}>
            <FileSearch className="w-7 h-7" />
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
                <Link2 className={`w-4 h-4 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]/70'}`} />
              </div>
              <input
                type="text"
                value={fileInput}
                onChange={(e) => {
                  setFileInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. 123456 or /f/123456"
                className={`w-full pl-10 pr-4 py-3 text-sm bg-[#000000] border rounded-xl outline-none text-[#E1DCC9] placeholder-[#E1DCC9]/30 font-mono tracking-wider transition-colors ${
                  isCrimson ? 'border-[#830000]/60 focus:border-[#FF0000]' : 'border-[#412D15] focus:border-[#E1DCC9]'
                }`}
                autoFocus
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-400 pt-1">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className={`w-full py-3.5 px-6 rounded-xl font-extrabold text-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-md ${
              isCrimson
                ? 'bg-gradient-to-r from-[#FF0000] via-[#BC0202] to-[#830000] hover:brightness-110 text-white shadow-[#FF0000]/25'
                : 'bg-gradient-to-r from-[#E1DCC9] via-[#D5CCA6] to-[#C8BEA0] hover:from-white hover:to-[#E1DCC9] text-[#1F150C]'
            }`}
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#000000] border text-xs font-semibold transition-colors cursor-pointer ${
                isCrimson
                  ? 'border-[#830000]/60 text-[#E1DCC9] hover:border-[#FF0000]'
                  : 'border-[#412D15] text-[#E1DCC9] hover:border-[#E1DCC9]/40'
              }`}
            >
              <FileText className={`w-3.5 h-3.5 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
              <span>test_custom_id.txt (ID: 987654)</span>
              <ExternalLink className="w-3 h-3 ml-0.5 opacity-60" />
            </button>
          </div>
        </div>

        {/* Security Assurance */}
        <div className="flex items-center justify-center gap-2 text-xs text-[#E1DCC9]/60 pt-1">
          <ShieldCheck className={`w-4 h-4 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]'}`} />
          <span>Direct 6-Digit Access &bull; No password needed</span>
        </div>
      </div>
    </div>
  );
};

export default LookupPage;
