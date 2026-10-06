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
      <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <Spinner size="lg" className="text-blue-500" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Formatting Word document...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h4 className="font-semibold text-slate-800 dark:text-slate-200">Unable to load document</h4>
        <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
      </div>
    );
  }

  return (
    <div className={`w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden flex flex-col ${
      isFullscreen ? 'h-full flex-1' : ''
    }`}>
      {/* Top Document Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 px-4 py-2 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-500 shrink-0" />
          <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-xs">{filename}</span>
        </div>
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1 font-medium"
            title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-blue-500" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-blue-500" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
          </button>
        )}
      </div>

      {/* Document Body Wrapper */}
      <div className={`w-full flex justify-center py-6 bg-slate-100 dark:bg-slate-950/50 p-2 sm:p-6 overflow-auto ${
        isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[75vh]'
      }`}>
        {/* Paper-style document wrapper */}
        <div className="w-full max-w-4xl bg-white text-slate-900 p-8 sm:p-14 rounded-2xl shadow-soft-lg border border-slate-200/80 min-h-[500px]">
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
