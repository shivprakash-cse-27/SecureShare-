import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  Shield,
  UploadCloud,
  Eye,
  Menu,
  X,
  Palette,
  Flame,
  Sun
} from 'lucide-react';

import { useBrandTheme } from './context/ThemeContext';
import UploadPage from './pages/UploadPage';
import AccessPage from './pages/AccessPage';
import LookupPage from './pages/LookupPage';
import NotFoundPage from './pages/NotFoundPage';

export const App = () => {
  const { theme, toggleTheme, setTheme } = useBrandTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isCrimson = theme === 'crimson';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isUploadActive = location.pathname === '/';
  const isViewActive = location.pathname === '/view' || location.pathname === '/access' || location.pathname.startsWith('/f/');

  return (
    <div className={`min-h-screen flex flex-col bg-[#000000] text-[#E1DCC9] relative overflow-x-hidden ${
      isCrimson ? 'selection:bg-[#830000] selection:text-white' : 'selection:bg-[#412D15] selection:text-[#E1DCC9]'
    }`}>
      {/* Ambient Background Glows dynamically adapting to the active theme */}
      {isCrimson ? (
        <>
          {/* Crimson Red Glows matching media_1791297033504.jpg */}
          <div className="absolute top-0 left-0 w-[550px] h-[550px] bg-gradient-to-br from-[#FF0000]/25 via-[#830000]/15 to-transparent rounded-full blur-3xl pointer-events-none -translate-x-1/3 -translate-y-1/3 transition-all duration-700" />
          <div className="absolute top-1/4 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-[#BC0202]/20 via-[#830000]/10 to-transparent rounded-full blur-3xl pointer-events-none translate-x-1/3 transition-all duration-700" />
          <div className="absolute bottom-0 left-1/4 w-[700px] h-[700px] bg-[#830000]/15 rounded-full blur-3xl pointer-events-none transition-all duration-700" />
        </>
      ) : (
        <>
          {/* Bronze Cream Glows matching media_1791296273595.jpg */}
          <div className="absolute top-0 left-0 w-96 h-96 bg-[#412D15]/25 rounded-full blur-3xl pointer-events-none -translate-x-1/2 -translate-y-1/2 transition-all duration-700" />
          <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-[#412D15]/20 rounded-full blur-3xl pointer-events-none translate-x-1/3 transition-all duration-700" />
          <div className="absolute bottom-0 left-1/4 w-[600px] h-[600px] bg-[#412D15]/15 rounded-full blur-3xl pointer-events-none transition-all duration-700" />
        </>
      )}

      {/* Navbar supporting both themes */}
      <header className={`sticky top-0 z-50 w-full bg-[#000000]/90 backdrop-blur-md border-b transition-colors duration-300 ${
        isCrimson ? 'border-[#830000]/60' : 'border-[#412D15]'
      }`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo & Version */}
          <Link
            to="/"
            className="flex items-center gap-3 group focus:outline-none rounded-xl transition-all"
            aria-label="SecureShare Home"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm transition-all ${
              isCrimson
                ? 'bg-gradient-to-br from-[#830000] to-[#BC0202] border border-[#FF0000]/40 text-white shadow-[#FF0000]/20'
                : 'bg-[#1F150C] border border-[#412D15] text-[#E1DCC9]'
            }`}>
              <Shield className={`w-5 h-5 ${isCrimson ? 'fill-white/20 text-white' : 'fill-[#E1DCC9]/10 text-[#E1DCC9]'}`} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-[#E1DCC9] group-hover:text-white transition-colors">
                SecureShare
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono transition-colors ${
                isCrimson
                  ? 'bg-[#1F150C] text-[#FF0000] border border-[#830000]'
                  : 'bg-[#1F150C] text-[#E1DCC9]/70 border border-[#412D15]'
              }`}>
                V2.0
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-3">
            {/* Upload Button */}
            <Link
              to="/"
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-150 shadow-sm ${
                isUploadActive
                  ? isCrimson
                    ? 'bg-gradient-to-r from-[#FF0000] to-[#BC0202] text-white shadow-[#FF0000]/25'
                    : 'bg-[#E1DCC9] text-[#1F150C] hover:bg-white'
                  : 'bg-transparent text-[#E1DCC9] hover:text-white hover:bg-[#1F150C] border border-[#412D15]'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            {/* View File Button */}
            <Link
              to="/view"
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                isViewActive
                  ? isCrimson
                    ? 'bg-[#BC0202] text-white shadow-sm shadow-[#FF0000]/20'
                    : 'bg-[#E1DCC9] text-[#1F150C] font-bold shadow-sm'
                  : 'text-[#E1DCC9] hover:text-white hover:bg-[#1F150C]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            {/* Interactive Theme Switcher Toggle Pill */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-200 border cursor-pointer ${
                isCrimson
                  ? 'bg-[#1F150C] border-[#830000] text-[#FF0000] hover:border-[#FF0000] shadow-sm'
                  : 'bg-[#1F150C] border-[#412D15] text-[#E1DCC9] hover:border-[#E1DCC9]/60 shadow-sm'
              }`}
              title={isCrimson ? 'Switch to Bronze Cream Theme' : 'Switch to Crimson Red Theme'}
            >
              {isCrimson ? (
                <>
                  <Flame className="w-3.5 h-3.5 text-[#FF0000]" />
                  <span>Crimson Red</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E1DCC9]" />
                  <span>Bronze Cream</span>
                </>
              )}
            </button>
          </nav>

          {/* Mobile Menu Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className={`p-2 rounded-xl border text-xs font-bold transition-all ${
                isCrimson
                  ? 'bg-[#1F150C] border-[#830000] text-[#FF0000]'
                  : 'bg-[#1F150C] border-[#412D15] text-[#E1DCC9]'
              }`}
              aria-label="Toggle brand theme"
            >
              {isCrimson ? <Flame className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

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
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                isUploadActive
                  ? isCrimson ? 'bg-[#FF0000] text-white' : 'bg-[#E1DCC9] text-[#1F150C]'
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
                  ? isCrimson ? 'bg-[#BC0202] text-white' : 'bg-[#E1DCC9] text-[#1F150C] font-bold'
                  : 'text-[#E1DCC9] bg-[#1F150C] border border-[#412D15]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            {/* Mobile Theme Selector Switch */}
            <div className="pt-2 border-t border-[#412D15] flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('crimson')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  isCrimson
                    ? 'bg-[#1F150C] border-[#FF0000] text-[#FF0000]'
                    : 'bg-[#000000] border-[#412D15] text-[#E1DCC9]/60'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Crimson Theme</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('bronze')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  !isCrimson
                    ? 'bg-[#1F150C] border-[#E1DCC9] text-[#E1DCC9]'
                    : 'bg-[#000000] border-[#412D15] text-[#E1DCC9]/60'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Bronze Theme</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Body */}
      <main className="flex-1 flex flex-col justify-start relative z-10">
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/view" element={<LookupPage />} />
          <Route path="/access" element={<LookupPage />} />
          <Route path="/f/:fileId" element={<AccessPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {/* Footer matching screenshots */}
      <footer className={`w-full border-t bg-[#000000] py-6 mt-16 relative z-10 transition-colors ${
        isCrimson ? 'border-[#830000]/60' : 'border-[#412D15]'
      }`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E1DCC9]/60">
          <div className="flex items-center gap-2">
            <Shield className={`w-4 h-4 shrink-0 ${isCrimson ? 'text-[#FF0000]' : 'text-[#E1DCC9]/70'}`} />
            <span>Instant 6-Digit File Sharing &bull; Direct Previews &amp; Downloads</span>
          </div>
          <div className="font-mono text-[11px] text-[#E1DCC9]/60">
            &copy; 2026 SecureShare. Production Quality.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
