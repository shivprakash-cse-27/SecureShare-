import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';

export const NotFoundPage = () => {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-[var(--surface-dark)] border border-[var(--border-subtle)] text-[var(--accent-cta)] flex items-center justify-center shadow-md">
        <FileQuestion className="w-8 h-8 text-current" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
          Page Not Found
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-sm">
          The requested page does not exist or the URL link may be mistyped.
        </p>
      </div>

      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm shadow-theme-cta active:scale-[0.99]"
          style={{
            background: 'var(--cta-btn-bg)',
            color: 'var(--cta-btn-text)'
          }}
        >
          <ArrowLeft className="w-4 h-4 text-current" />
          <span>Back to Home</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
