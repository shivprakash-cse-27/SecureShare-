import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Table, AlertCircle, FileSpreadsheet, Maximize2, Minimize2 } from 'lucide-react';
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

    // Convert sheet to 2D array of rows
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    // Limit to 1000 rows as specified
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
      <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <Spinner size="lg" className="text-emerald-500" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Loading spreadsheet data...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h4 className="font-semibold text-slate-800 dark:text-slate-200">Unable to load spreadsheet</h4>
        <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
      </div>
    );
  }

  const headers = data.length > 0 ? data[0] : [];
  const rows = data.length > 1 ? data.slice(1) : [];

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden flex flex-col ${
      isFullscreen ? 'h-full flex-1' : ''
    }`}>
      {/* Top Bar with Sheet Tabs & Full Size */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-thin">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
          {sheets.map((name) => (
            <button
              key={name}
              onClick={() => handleTabChange(name)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeSheet === name
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="text-[11px] font-medium text-slate-400 bg-slate-200/60 dark:bg-slate-800/60 px-2 py-0.5 rounded">
            Showing first 1000 rows
          </div>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs transition-colors flex items-center gap-1 font-medium"
              title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Spreadsheet Table Container */}
      <div className={`overflow-auto border-t border-slate-100 dark:border-slate-800/60 ${
        isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[70vh]'
      }`}>
        {data.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">The selected sheet is empty.</div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100/90 dark:bg-slate-800/90 backdrop-blur sticky top-0 z-10 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                {/* Row Number Header */}
                <th className="py-2.5 px-3 w-12 text-center bg-slate-200/70 dark:bg-slate-850 border-r border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-400 select-none">
                  #
                </th>
                {headers.map((col, idx) => (
                  <th
                    key={idx}
                    className="py-2.5 px-4 font-semibold border-r border-slate-200 dark:border-slate-700 whitespace-nowrap"
                  >
                    {col !== '' ? String(col) : `Col ${idx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2 px-3 text-center bg-slate-50 dark:bg-slate-950/40 border-r border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-400 select-none">
                    {rowIdx + 1}
                  </td>
                  {headers.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className="py-2 px-4 border-r border-slate-100 dark:border-slate-800/50 whitespace-nowrap text-slate-800 dark:text-slate-200 max-w-xs truncate"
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
