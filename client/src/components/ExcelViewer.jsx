import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { AlertCircle, FileSpreadsheet, Maximize2, Minimize2 } from 'lucide-react';
import Spinner from './Spinner';

export const ExcelViewer = ({ src, filename = 'Spreadsheet', isFullscreen = false, onToggleFullscreen }) => {
  const [sheets, setSheets] = useState([]);
  const [activeSheet, setActiveSheet] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [workbook, setWorkbook] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadWorkbook = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(src);
        if (!response.ok) {
          throw new Error(`Failed to load spreadsheet (${response.status})`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const wb = XLSX.read(arrayBuffer, { type: 'array' });

        if (!wb.SheetNames || wb.SheetNames.length === 0) {
          throw new Error('Workbook contains no sheets.');
        }

        if (isMounted) {
          setWorkbook(wb);
          setSheets(wb.SheetNames);
          setActiveSheet(wb.SheetNames[0]);
          parseSheetData(wb, wb.SheetNames[0]);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to parse spreadsheet file.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadWorkbook();

    return () => {
      isMounted = false;
    };
  }, [src]);

  const parseSheetData = (wb, sheetName) => {
    const ws = wb.Sheets[sheetName];
    if (!ws) {
      setData([]);
      return;
    }

    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const truncated = rows.slice(0, 1000);
    setData(truncated);
  };

  const handleTabChange = (sheetName) => {
    setActiveSheet(sheetName);
    if (workbook) {
      parseSheetData(workbook, sheetName);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)]">
        <Spinner size="lg" className="text-[var(--accent-cta)]" />
        <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
          Loading spreadsheet data...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-[var(--surface-dark)] rounded-2xl border border-[var(--error-color)] space-y-3">
        <AlertCircle className="w-10 h-10 text-[var(--error-color)] mx-auto" />
        <h4 className="font-bold text-[var(--text-primary)]">Unable to load spreadsheet</h4>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{error}</p>
      </div>
    );
  }

  const headers = data.length > 0 ? data[0] : [];
  const rows = data.length > 1 ? data.slice(1) : [];

  return (
    <div className={`bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden flex flex-col transition-colors ${
      isFullscreen ? 'h-full flex-1' : ''
    }`}>
      {/* Top Bar with Sheet Tabs & Controls */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          <FileSpreadsheet className="w-4 h-4 text-[var(--accent-cta)] shrink-0" />
          {sheets.map((name) => (
            <button
              key={name}
              onClick={() => handleTabChange(name)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeSheet === name
                  ? 'bg-[var(--surface-dark)] text-[var(--accent-cta)] border border-[var(--border-focus)]'
                  : 'text-[var(--text-secondary)] hover:text-white hover:bg-[var(--surface-secondary)]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="text-[11px] font-mono text-[var(--text-muted)] bg-[var(--surface-dark)] border border-[var(--border-subtle)] px-2 py-0.5 rounded">
            Showing first 1000 rows
          </div>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="px-2.5 py-1 rounded-lg bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs transition-colors flex items-center gap-1 font-medium cursor-pointer"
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
      </div>

      {/* Spreadsheet Table Container */}
      <div className={`overflow-auto border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] ${
        isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[70vh]'
      }`}>
        {data.length === 0 ? (
          <div className="p-12 text-center text-xs text-[var(--text-muted)]">The selected sheet is empty.</div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--surface-dark)] sticky top-0 z-10 text-[var(--text-primary)] font-bold border-b border-[var(--border-subtle)]">
              <tr>
                <th className="py-2.5 px-3 w-12 text-center bg-[var(--bg-primary)] border-r border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-muted)] select-none">
                  #
                </th>
                {headers.map((col, idx) => (
                  <th
                    key={idx}
                    className="py-2.5 px-4 font-bold border-r border-[var(--border-subtle)] whitespace-nowrap"
                  >
                    {col !== '' ? String(col) : `Col ${idx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-[var(--surface-secondary)]/50 transition-colors"
                >
                  <td className="py-2 px-3 text-center bg-[var(--bg-primary)] border-r border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-muted)] select-none">
                    {rowIdx + 1}
                  </td>
                  {headers.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className="py-2 px-4 border-r border-[var(--border-subtle)]/60 whitespace-nowrap text-[var(--text-primary)] max-w-xs truncate"
                      title={row[colIdx] !== undefined ? String(row[colIdx]) : ''}
                    >
                      {row[colIdx] !== undefined ? String(row[colIdx]) : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ExcelViewer;
