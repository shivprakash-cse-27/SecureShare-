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
      <div className="flex flex-col items-center justify-center p-16 space-y-3 bg-[#1F150C] rounded-2xl border border-[#412D15]">
        <Spinner size="lg" className="text-[#FF0000]" />
        <p className="text-xs sm:text-sm font-medium text-[#E1DCC9]/70">
          Loading spreadsheet data...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-[#1F150C] rounded-2xl border border-[#830000] space-y-3">
        <AlertCircle className="w-10 h-10 text-[#FF0000] mx-auto" />
        <h4 className="font-bold text-[#E1DCC9]">Unable to load spreadsheet</h4>
        <p className="text-xs sm:text-sm text-[#E1DCC9]/70">{error}</p>
      </div>
    );
  }

  const headers = data.length > 0 ? data[0] : [];
  const rows = data.length > 1 ? data.slice(1) : [];

  return (
    <div className={`bg-[#1F150C] rounded-2xl border border-[#412D15] overflow-hidden flex flex-col ${
      isFullscreen ? 'h-full flex-1' : ''
    }`}>
      {/* Top Bar with Sheet Tabs & Controls */}
      <div className="border-b border-[#412D15] bg-[#000000] px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          <FileSpreadsheet className="w-4 h-4 text-[#BC0202] shrink-0" />
          {sheets.map((name) => (
            <button
              key={name}
              onClick={() => handleTabChange(name)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeSheet === name
                  ? 'bg-[#1F150C] text-[#FF0000] border border-[#830000]'
                  : 'text-[#E1DCC9]/70 hover:text-white hover:bg-[#1F150C]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="text-[11px] font-mono text-[#E1DCC9]/50 bg-[#000000] border border-[#412D15] px-2 py-0.5 rounded">
            Showing first 1000 rows
          </div>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="px-2.5 py-1 rounded-lg bg-[#1F150C] hover:bg-[#412D15] border border-[#412D15] text-[#E1DCC9] text-xs transition-colors flex items-center gap-1 font-medium cursor-pointer"
              title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-[#FF0000]" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-[#BC0202]" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Spreadsheet Table Container */}
      <div className={`overflow-auto border-t border-[#412D15] bg-[#000000] ${
        isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[70vh]'
      }`}>
        {data.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#E1DCC9]/50">The selected sheet is empty.</div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#1F150C] sticky top-0 z-10 text-[#E1DCC9] font-bold border-b border-[#412D15]">
              <tr>
                <th className="py-2.5 px-3 w-12 text-center bg-[#000000] border-r border-[#412D15] font-mono text-[10px] text-[#E1DCC9]/40 select-none">
                  #
                </th>
                {headers.map((col, idx) => (
                  <th
                    key={idx}
                    className="py-2.5 px-4 font-bold border-r border-[#412D15] whitespace-nowrap"
                  >
                    {col !== '' ? String(col) : `Col ${idx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#412D15]/60">
              {rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-[#1F150C]/60 transition-colors"
                >
                  <td className="py-2 px-3 text-center bg-[#000000] border-r border-[#412D15] font-mono text-[11px] text-[#E1DCC9]/40 select-none">
                    {rowIdx + 1}
                  </td>
                  {headers.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className="py-2 px-4 border-r border-[#412D15]/60 whitespace-nowrap text-[#E1DCC9] max-w-xs truncate"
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
