import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  Shield,
  UploadCloud,
  Eye,
  Menu,
  X,
  Sun,
  Flame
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
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] relative overflow-x-hidden transition-colors duration-200">
      {/* Ambient Corner Glows — Identical layout, color driven by CSS variable */}
      <div
        className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full blur-3xl pointer-events-none -translate-x-1/3 -translate-y-1/3 transition-all duration-300"
        style={{
          background: isCrimson
            ? 'radial-gradient(circle, rgba(255,0,0,0.22) 0%, rgba(131,0,0,0.12) 60%, transparent 80%)'
            : 'radial-gradient(circle, rgba(65,45,21,0.28) 0%, rgba(90,61,28,0.15) 60%, transparent 80%)'
        }}
      />
      <div
        className="absolute top-1/4 right-0 w-[550px] h-[550px] rounded-full blur-3xl pointer-events-none translate-x-1/3 transition-all duration-300"
        style={{
          background: isCrimson
            ? 'radial-gradient(circle, rgba(188,2,2,0.18) 0%, rgba(131,0,0,0.10) 60%, transparent 80%)'
            : 'radial-gradient(circle, rgba(65,45,21,0.22) 0%, rgba(90,61,28,0.10) 60%, transparent 80%)'
        }}
      />
      <div
        className="absolute bottom-0 left-1/4 w-[600px] h-[600px] rounded-full blur-3xl pointer-events-none transition-all duration-300"
        style={{
          background: isCrimson
            ? 'radial-gradient(circle, rgba(131,0,0,0.14) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(65,45,21,0.16) 0%, transparent 70%)'
        }}
      />

      {/* Navbar — Identical component structure in both themes */}
      <header className="sticky top-0 z-50 w-full bg-[var(--bg-primary)]/90 backdrop-blur-md border-b border-[var(--border-subtle)] transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo & Version */}
          <Link
            to="/"
            className="flex items-center gap-3 group focus:outline-none rounded-xl transition-all"
            aria-label="SecureShare Home"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm border transition-all duration-200"
              style={{
                background: 'var(--logo-bg)',
                borderColor: 'var(--logo-border)',
                color: 'var(--logo-icon)'
              }}
            >
              <Shield className="w-5 h-5 fill-current/15 text-current" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-[var(--text-primary)] group-hover:text-white transition-colors">
                SecureShare
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] transition-colors duration-200">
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
                  ? 'shadow-theme-cta'
                  : 'bg-transparent text-[var(--text-primary)] hover:text-white hover:bg-[var(--surface-secondary)] border border-[var(--border-subtle)]'
              }`}
              style={{
                background: isUploadActive ? 'var(--nav-btn-bg)' : undefined,
                color: isUploadActive ? 'var(--nav-btn-text)' : undefined
              }}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            {/* View File Button */}
            <Link
              to="/view"
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                isViewActive
                  ? 'bg-[var(--surface-secondary)] text-[var(--accent-cta)] border border-[var(--border-focus)] shadow-sm'
                  : 'text-[var(--text-primary)] hover:text-white hover:bg-[var(--surface-secondary)]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            {/* Theme Toggle Button matching Sun/Flame icon in screenshots */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-[var(--text-primary)] hover:text-white bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-focus)] rounded-full transition-all duration-200 cursor-pointer flex items-center justify-center shadow-xs"
              aria-label={isCrimson ? 'Switch to Bronze Cream theme' : 'Switch to Crimson Red theme'}
              title={isCrimson ? 'Switch to Bronze Cream (Current: Crimson Red)' : 'Switch to Crimson Red (Current: Bronze Cream)'}
            >
              {isCrimson ? (
                <Flame className="w-4 h-4 text-[var(--accent-cta)] animate-in spin-in-180 duration-300" />
              ) : (
                <Sun className="w-4 h-4 text-[var(--accent-cta)] animate-in spin-in-180 duration-300" />
              )}
            </button>
          </nav>

          {/* Mobile Menu Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-[var(--surface-dark)] border border-[var(--border-subtle)] text-[var(--accent-cta)] cursor-pointer"
              aria-label="Toggle visual theme"
            >
              {isCrimson ? <Flame className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-[var(--surface-dark)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:text-white focus:outline-none cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-4 space-y-2 animate-in slide-in-from-top-2 duration-150">
            <Link
              to="/"
              className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold transition-all shadow-sm"
              style={{
                background: isUploadActive ? 'var(--nav-btn-bg)' : 'var(--surface-dark)',
                color: isUploadActive ? 'var(--nav-btn-text)' : 'var(--text-primary)',
                border: isUploadActive ? undefined : '1px solid var(--border-subtle)'
              }}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </Link>

            <Link
              to="/view"
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                isViewActive
                  ? 'bg-[var(--surface-secondary)] text-[var(--accent-cta)] border border-[var(--border-focus)]'
                  : 'text-[var(--text-primary)] bg-[var(--surface-dark)] border border-[var(--border-subtle)]'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>View File</span>
            </Link>

            {/* Mobile Theme Selector Switch */}
            <div className="pt-2 border-t border-[var(--border-subtle)] flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('crimson')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  isCrimson
                    ? 'bg-[var(--surface-dark)] border-[#FF0000] text-[#FF0000]'
                    : 'bg-[var(--bg-primary)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Crimson Red</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('bronze')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  !isCrimson
                    ? 'bg-[var(--surface-dark)] border-[#E1DCC9] text-[#E1DCC9]'
                    : 'bg-[var(--bg-primary)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Bronze Cream</span>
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

      {/* Footer — Identical layout and typography in both themes */}
      <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] py-6 mt-16 relative z-10 transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[var(--accent-cta)] shrink-0 transition-colors" />
            <span>SecureShare &bull; Instant 6-Digit File Sharing</span>
          </div>
          <div className="font-mono text-[11px] text-[var(--text-muted)]">
            &copy; 2026 SecureShare. Production Quality.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
