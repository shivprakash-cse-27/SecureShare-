import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  Shield,
  Lock,
  Sun,
  Moon,
  UploadCloud,
  FileSearch,
  Eye,
  FileCheck,
  Github,
  Heart
} from 'lucide-react';

import UploadPage from './pages/UploadPage';
import AccessPage from './pages/AccessPage';
import LookupPage from './pages/LookupPage';
import NotFoundPage from './pages/NotFoundPage';

export const App = () => {
  // Theme state with localStorage + system preference fallback
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('secureshare_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('secureshare_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('secureshare_theme', 'light');
    }
  }, [darkMode]);

  const location = useLocation();

  const isUploadActive = location.pathname === '/';
  const isViewActive = location.pathname === '/view' || location.pathname === '/access' || location.pathname.startsWith('/f/');

  return (
    <div className="min-h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo & Tagline */}
          <Link
            to="/"
            className="flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-xl py-1 px-1.5 -ml-1.5 transition-all"
            aria-label="SecureShare Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-brand-500/25 group-hover:scale-105 transition-transform">
              <Shield className="w-5 h-5 fill-white/20" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  SecureShare
                </span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-brand-50 dark:bg-brand-950/80 text-brand-600 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 -mt-0.5 hidden xs:block">
                Share Files. Keep Them Safe.
              </p>
            </div>
          </Link>

          {/* Navigation Links & Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Upload Button */}
            <Link
              to="/"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                isUploadActive
                  ? 'bg-brand-50 dark:bg-brand-950/80 text-brand-600 dark:text-brand-300 border border-brand-200/60 dark:border-brand-800/80'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            {/* View / Access File Button */}
            <Link
              to="/view"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                isViewActive
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            {/* Dark / Light Mode Switch */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors ml-1"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="flex-1 flex flex-col justify-start">
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/view" element={<LookupPage />} />
          <Route path="/access" element={<LookupPage />} />
          <Route path="/f/:fileId" element={<AccessPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {/* Production Footer */}
      <footer className="w-full border-t border-slate-200/80 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/50 py-6 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 dark:text-slate-500">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-brand-500 shrink-0" />
            <span>Instant 6-Digit File Sharing &bull; Direct Previews &amp; Downloads</span>
          </div>
          <div>
            <span>&copy; {new Date().getFullYear()} SecureShare. Production Quality.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
