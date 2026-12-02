import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { getXlsxExportUrl } from '../services/gvizJsonp';
import {
  DEFAULT_SPREADSHEET_ID,
  extractSpreadsheetId,
} from '../services/googleSheets';
import type { TabParseStat } from '../types/shifts';

interface DataSourcePanelProps {
  spreadsheetId: string;
  isLoading: boolean;
  errorMessage: string | null;
  statusMessage: string | null;
  tabStats?: TabParseStat[];
  onChangeSpreadsheetId: (id: string) => void;
  onImportFile: (file: File) => void;
}

export function DataSourcePanel({
  spreadsheetId,
  isLoading,
  errorMessage,
  statusMessage,
  tabStats,
  onChangeSpreadsheetId,
  onImportFile,
}: DataSourcePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sheetUrlDraft, setSheetUrlDraft] = useState(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
  );
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const exportUrlDefault = getXlsxExportUrl(spreadsheetId);

  const commitSheetUrl = (raw: string) => {
    setSheetUrlDraft(raw);
    const id = extractSpreadsheetId(raw);
    if (id) {
      setUrlError(null);
      if (id !== spreadsheetId) {
        onChangeSpreadsheetId(id);
      }
    } else if (raw.trim().length > 0) {
      setUrlError('Paste a valid Google Sheets URL or spreadsheet ID.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onImportFile(file);
  };

  return (
    <div className="space-y-4">
      {/* Google Sheet URL input */}
      <div>
        <label
          htmlFor="sheet-url-input"
          className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
        >
          Google Sheet URL or ID
        </label>
        <input
          id="sheet-url-input"
          type="text"
          value={sheetUrlDraft}
          onChange={(e) => commitSheetUrl(e.target.value)}
          placeholder="https://docs.google.com/spreadsheets/d/..."
          className="w-full min-h-[40px] px-3 rounded-lg border border-[#D8DEE8] dark:border-[#263447] bg-white dark:bg-[#0E151E] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono focus:outline-none focus:border-[#0F5C4D] dark:focus:border-[#2DD4BF] transition-colors"
        />
        {urlError && (
          <p className="text-[11px] text-[#8C2B27] dark:text-[#FCA5A5] mt-1">
            {urlError}
          </p>
        )}
        {spreadsheetId !== DEFAULT_SPREADSHEET_ID && (
          <button
            type="button"
            onClick={() => {
              setSheetUrlDraft(
                `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit`
              );
              onChangeSpreadsheetId(DEFAULT_SPREADSHEET_ID);
            }}
            className="text-[11px] text-[#0F5C4D] dark:text-[#2DD4BF] hover:underline mt-1"
          >
            Reset to default sheet
          </button>
        )}
      </div>

      {/* Direct Export All Pages (.xlsx) + Local Parse */}
      <div className="space-y-3">
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Downloads{' '}
          <strong className="text-slate-800 dark:text-slate-200 font-semibold">
            every single page
          </strong>{' '}
          as an Excel file, then parses all tabs locally on your device.
        </p>

        <a
          href={exportUrlDefault}
          download="shifts.xlsx"
          target="_blank"
          rel="noopener"
          className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F5C4D] dark:bg-[#0D9488] text-white text-sm font-medium hover:bg-[#0B4539] dark:hover:bg-[#0F766E] transition-colors inline-flex items-center justify-center gap-2 active:scale-[0.99]"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>1. Download all pages (.xlsx)</span>
        </a>

        <div
          role="button"
          tabIndex={0}
          aria-disabled={isLoading}
          onClick={() => !isLoading && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (!isLoading && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed px-4 py-5 text-center cursor-pointer transition-colors ${
            isLoading
              ? 'opacity-60 pointer-events-none border-[#CFD7E3] dark:border-[#29374A] bg-[#F8FAFC] dark:bg-[#0E151E]'
              : isDragging
              ? 'border-[#0F5C4D] dark:border-[#2DD4BF] bg-[#E6F4F0]/60 dark:bg-[#0D322C]/60'
              : 'border-[#CFD7E3] dark:border-[#29374A] bg-[#F8FAFC] dark:bg-[#0E151E] hover:border-[#0F5C4D]/60 dark:hover:border-[#2DD4BF]/60'
          }`}
        >
          <Upload
            className="w-5 h-5 text-[#0F5C4D] dark:text-[#2DD4BF] mx-auto mb-1.5"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isLoading
              ? 'Reading spreadsheet…'
              : '2. Tap to choose downloaded .xlsx file'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Parses all tabs locally and saves to this device for instant reload
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Choose downloaded Excel spreadsheet file"
          />
        </div>
      </div>

      {/* Alerts & Diagnostics */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-[#FDF2F2] dark:bg-[#38171A] border border-[#F3C6C6] dark:border-[#63262C] px-3.5 py-2.5 text-xs text-[#8C2B27] dark:text-[#FCA5A5] leading-relaxed"
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && !errorMessage && (
        <div className="rounded-xl bg-[#E6F4F0] dark:bg-[#0D322C] border border-[#B9E2D7] dark:border-[#19544A] px-3.5 py-2.5 text-xs text-[#0A4A3E] dark:text-[#7CE8D8]">
          {statusMessage}
        </div>
      )}

      {tabStats && tabStats.length > 0 && (
        <div className="pt-2.5 border-t border-[#E6EBF2] dark:border-[#1E2A38] text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Pages read:{' '}
          </span>
          {tabStats.map((t, idx) => (
            <span key={`${t.title}-${idx}`}>
              {idx > 0 ? ', ' : ''}
              <span
                className={
                  t.warning
                    ? 'text-[#8C2B27] dark:text-[#FCA5A5]'
                    : 'text-slate-700 dark:text-slate-300'
                }
              >
                {t.title} ({t.shiftCount}
                {t.warning ? ` — ${t.warning}` : ''})
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
