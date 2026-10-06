import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  Shield,
  UploadCloud,
  Eye,
  Sun,
  Moon,
  Menu,
  X
} from 'lucide-react';

import UploadPage from './pages/UploadPage';
import AccessPage from './pages/AccessPage';
import LookupPage from './pages/LookupPage';
import NotFoundPage from './pages/NotFoundPage';

export const App = () => {
  // Theme state
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('secureshare_theme');
    if (saved) return saved === 'dark';
    return true; // Default to dark for premium SaaS aesthetic
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('secureshare_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('secureshare_theme', 'light');
    }
  }, [darkMode]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isUploadActive = location.pathname === '/';
  const isViewActive = location.pathname === '/view' || location.pathname === '/access' || location.pathname.startsWith('/f/');

  return (
    <div className="min-h-screen flex flex-col bg-[#000000] text-[#E1DCC9] selection:bg-[#830000] selection:text-white">
      {/* Compact SaaS Navbar */}
      <header className="sticky top-0 z-50 w-full bg-[#000000]/90 backdrop-blur-md border-b border-[#412D15]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo & Version */}
          <Link
            to="/"
            className="flex items-center gap-3 group focus:outline-none rounded-xl transition-all"
            aria-label="SecureShare Home"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#830000] to-[#BC0202] text-white flex items-center justify-center shadow-sm border border-[#FF0000]/30 group-hover:scale-105 transition-transform">
              <Shield className="w-5 h-5 fill-white/20 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-[#E1DCC9] group-hover:text-white transition-colors">
                SecureShare
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-[#1F150C] text-[#FF0000] border border-[#830000]/60">
                V2.0
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links & Controls */}
          <nav className="hidden md:flex items-center gap-2">
            {/* Upload Button */}
            <Link
              to="/"
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                isUploadActive
                  ? 'bg-[#BC0202] text-white shadow-sm shadow-[#FF0000]/20'
                  : 'text-[#E1DCC9]/80 hover:text-white hover:bg-[#1F150C]'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            {/* View File Button */}
            <Link
              to="/view"
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                isViewActive
                  ? 'bg-[#BC0202] text-white shadow-sm shadow-[#FF0000]/20'
                  : 'text-[#E1DCC9]/80 hover:text-white hover:bg-[#1F150C]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 text-[#E1DCC9]/70 hover:text-[#E1DCC9] hover:bg-[#1F150C] border border-transparent hover:border-[#412D15] rounded-xl transition-colors ml-1 cursor-pointer"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#E1DCC9]" /> : <Moon className="w-4 h-4 text-[#E1DCC9]" />}
            </button>
          </nav>

          {/* Mobile Hamburger Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-[#1F150C] border border-[#412D15] text-[#E1DCC9] hover:text-white focus:outline-none cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#412D15] bg-[#000000] px-4 py-4 space-y-2 animate-in slide-in-from-top-2 duration-150">
            <Link
              to="/"
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                isUploadActive
                  ? 'bg-[#BC0202] text-white'
                  : 'text-[#E1DCC9] bg-[#1F150C] border border-[#412D15]'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            <Link
              to="/view"
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                isViewActive
                  ? 'bg-[#BC0202] text-white'
                  : 'text-[#E1DCC9] bg-[#1F150C] border border-[#412D15]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium text-[#E1DCC9] bg-[#1F150C] border border-[#412D15]"
            >
              <span className="flex items-center gap-2">
                {darkMode ? <Sun className="w-4 h-4 text-[#E1DCC9]" /> : <Moon className="w-4 h-4 text-[#E1DCC9]" />}
                <span>Appearance</span>
              </span>
              <span className="text-xs uppercase font-mono text-[#E1DCC9]/60">
                {darkMode ? 'Dark' : 'Light'}
              </span>
            </button>
          </div>
        )}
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

      {/* SaaS Production Footer */}
      <footer className="w-full border-t border-[#412D15] bg-[#000000] py-6 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E1DCC9]/70">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-[#BC0202] shrink-0" />
            <span>Instant 6-Digit File Sharing &bull; Direct Previews &amp; Downloads</span>
          </div>
          <div className="font-mono text-[11px] text-[#E1DCC9]/60">
            &copy; {new Date().getFullYear()} SecureShare. Production Quality.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
