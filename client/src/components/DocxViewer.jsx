import React, { useState, useEffect } from 'react';
import mammoth from 'mammoth';
import DOMPurify from 'dompurify';
import { FileText, AlertCircle, Maximize2, Minimize2 } from 'lucide-react';
import Spinner from './Spinner';

export const DocxViewer = ({
  src,
  filename = 'Document',
  isFullscreen = false,
  onToggleFullscreen
}) => {
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const convertDocx = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(src);
        if (!response.ok) {
          throw new Error(`Failed to load document (${response.status})`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        
        // Sanitize output HTML with DOMPurify
        const cleanHtml = DOMPurify.sanitize(result.value, {
          ADD_TAGS: ['table', 'thead', 'tbody', 'tr', 'th', 'td', 'p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'span', 'b', 'i', 'u']
        });

        if (isMounted) {
          setHtmlContent(cleanHtml);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to parse DOCX document.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    convertDocx();

    return () => {
      isMounted = false;
    };
  }, [src]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)]">
        <Spinner size="lg" className="text-[var(--accent-cta)]" />
        <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
          Formatting Word document...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-[var(--surface-dark)] rounded-2xl border border-[var(--error-color)] space-y-3">
        <AlertCircle className="w-10 h-10 text-[var(--error-color)] mx-auto" />
        <h4 className="font-bold text-[var(--text-primary)]">Unable to load document</h4>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{error}</p>
      </div>
    );
  }

  return (
    <div className={`w-full bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden flex flex-col transition-colors ${
      isFullscreen ? 'h-full flex-1' : ''
    }`}>
      {/* Top Document Bar */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2 flex items-center justify-between text-xs text-[var(--text-primary)]">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[var(--accent-cta)] shrink-0" />
          <span className="font-medium text-[var(--text-primary)] truncate max-w-xs">{filename}</span>
        </div>
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="px-2.5 py-1 rounded-lg bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors flex items-center gap-1 font-medium cursor-pointer"
            title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
          </button>
        )}
      </div>

      {/* Document Body Wrapper */}
      <div className={`w-full flex justify-center py-6 bg-[var(--bg-primary)] p-2 sm:p-6 overflow-auto ${
        isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[75vh]'
      }`}>
        {/* Paper-style document wrapper */}
        <div className="w-full max-w-4xl bg-white text-slate-900 p-8 sm:p-14 rounded-2xl shadow-xl border border-slate-200 min-h-[500px]">
          <div
            className="prose prose-slate max-w-none 
              prose-headings:text-slate-900 prose-headings:font-bold
              prose-p:text-slate-700 prose-p:leading-relaxed prose-p:mb-4
              prose-table:border-collapse prose-table:w-full prose-table:my-4
              prose-th:border prose-th:border-slate-300 prose-th:bg-slate-100 prose-th:p-2.5 prose-th:text-left
              prose-td:border prose-td:border-slate-300 prose-td:p-2.5
              prose-ul:list-disc prose-ul:pl-6 prose-ol:list-decimal prose-ol:pl-6"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        </div>
      </div>
    </div>
  );
};

export default DocxViewer;
