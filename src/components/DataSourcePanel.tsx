import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  APPS_SCRIPT_SNIPPET,
  getXlsxExportUrl,
} from '../services/gvizJsonp';
import {
  DEFAULT_SPREADSHEET_ID,
  extractSpreadsheetId,
} from '../services/googleSheets';
import type { DateOrder, TabParseStat } from '../types/shifts';

export type SourceTab = 'jsonp' | 'xlsx' | 'appsscript';

interface DataSourcePanelProps {
  spreadsheetId: string;
  dateOrder: DateOrder;
  jsonpTabsInput: string;
  appsScriptUrl: string;
  isLoading: boolean;
  errorMessage: string | null;
  statusMessage: string | null;
  tabStats?: TabParseStat[];
  defaultTab?: SourceTab;
  onChangeSpreadsheetId: (id: string) => void;
  onChangeDateOrder: (order: DateOrder) => void;
  onChangeJsonpTabsInput: (val: string) => void;
  onChangeAppsScriptUrl: (val: string) => void;
  onFetchJsonp: (tabsInput: string) => void;
  onImportFile: (file: File) => void;
  onFetchAppsScript: (url: string) => void;
  onGoogleSignIn: () => void;
}

export function DataSourcePanel({
  spreadsheetId,
  dateOrder,
  jsonpTabsInput,
  appsScriptUrl,
  isLoading,
  errorMessage,
  statusMessage,
  tabStats,
  defaultTab = 'xlsx',
  onChangeSpreadsheetId,
  onChangeDateOrder,
  onChangeJsonpTabsInput,
  onChangeAppsScriptUrl,
  onFetchJsonp,
  onImportFile,
  onFetchAppsScript,
  onGoogleSignIn,
}: DataSourcePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<SourceTab>(defaultTab);
  const [sheetUrlDraft, setSheetUrlDraft] = useState(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
  );
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const exportUrlDefault = getXlsxExportUrl(spreadsheetId);
  const exportUrlAlt = getXlsxExportUrl(spreadsheetId, 1);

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

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Clipboard may be restricted in some browsers
    }
  };

  return (
    <div className="space-y-4">
      {/* Sheet URL & Date Order row */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_136px] gap-2.5">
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

        <div>
          <label
            htmlFor="date-order-select"
            className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
          >
            Date format
          </label>
          <select
            id="date-order-select"
            value={dateOrder}
            onChange={(e) => onChangeDateOrder(e.target.value as DateOrder)}
            className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#D8DEE8] dark:border-[#263447] bg-white dark:bg-[#0E151E] text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F5C4D] dark:focus:border-[#2DD4BF] transition-colors"
          >
            <option value="DMY">UK (DD/MM)</option>
            <option value="MDY">US (MM/DD)</option>
          </select>
        </div>
      </div>

      {/* Source Method Tabs */}
      <div
        role="tablist"
        aria-label="Spreadsheet connection method"
        className="grid grid-cols-3 p-1 bg-[#EAEFF5] dark:bg-[#0E151E] border border-transparent dark:border-[#1E2A38] rounded-xl gap-1"
      >
        {(
          [
            { id: 'jsonp', label: 'Live (No Login)' },
            { id: 'xlsx', label: 'All Tabs (.xlsx)' },
            { id: 'appsscript', label: 'Script / OAuth' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-white dark:bg-[#1B2635] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Browser-Session JSONP (gviz/tq) */}
      {activeTab === 'jsonp' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Pulls directly via your browser&apos;s Google session (no OAuth login or API key needed). Leave blank for the first page, or list tab names / GIDs to pull multiple pages live.
          </p>

          <div>
            <label
              htmlFor="jsonp-tabs-input"
              className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Page names or GIDs (optional, comma-separated)
            </label>
            <input
              id="jsonp-tabs-input"
              type="text"
              value={jsonpTabsInput}
              onChange={(e) => onChangeJsonpTabsInput(e.target.value)}
              placeholder="e.g. Nov 2026, Dec 2026 or gid:0, gid:123456"
              className="w-full min-h-[42px] px-3 rounded-lg border border-[#D8DEE8] dark:border-[#263447] bg-white dark:bg-[#0E151E] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F5C4D] dark:focus:border-[#2DD4BF]"
            />
          </div>

          <button
            type="button"
            onClick={() => onFetchJsonp(jsonpTabsInput)}
            disabled={isLoading || !spreadsheetId}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F5C4D] dark:bg-[#0D9488] text-white text-sm font-medium hover:bg-[#0B4539] dark:hover:bg-[#0F766E] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99]"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isLoading ? 'Pulling shifts…' : 'Pull live now (no login)'}</span>
          </button>
        </div>
      )}

      {/* Tab 2: 1-Click Direct Export All Pages (.xlsx) + Local Parse */}
      {activeTab === 'xlsx' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Downloads <strong className="text-slate-800 dark:text-slate-200 font-semibold">every single page</strong> directly as an Excel file using your browser&apos;s Google login—no typing tab names and no OAuth popup.
          </p>

          <div className="space-y-1.5">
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

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
              <span className="whitespace-nowrap">Wrong Gmail account?</span>
              <a
                href={exportUrlAlt}
                download="shifts.xlsx"
                target="_blank"
                rel="noopener"
                className="text-[#0F5C4D] dark:text-[#2DD4BF] font-medium hover:underline whitespace-nowrap"
              >
                Try 2nd account (/u/1)
              </a>
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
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
              isDragging
                ? 'border-[#0F5C4D] dark:border-[#2DD4BF] bg-[#E6F4F0]/60 dark:bg-[#0D322C]/60'
                : 'border-[#CFD7E3] dark:border-[#29374A] bg-[#F8FAFC] dark:bg-[#0E151E] hover:border-[#0F5C4D]/60 dark:hover:border-[#2DD4BF]/60'
            }`}
          >
            <Upload
              className="w-5 h-5 text-[#0F5C4D] dark:text-[#2DD4BF] mx-auto mb-1.5"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
              2. Tap to choose downloaded .xlsx file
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
      )}

      {/* Tab 3: Apps Script (Live All Pages) & Optional Google Sign-In */}
      {activeTab === 'appsscript' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              For automatic live sync across <strong className="text-slate-800 dark:text-slate-200 font-semibold">all tabs</strong> on a private sheet: in Google Sheets open <strong className="text-slate-800 dark:text-slate-200 font-semibold">Extensions → Apps Script</strong>, paste the snippet, and deploy as a <strong className="text-slate-800 dark:text-slate-200 font-semibold">Web app</strong> (Execute as: Me, Access: Anyone).
            </p>

            <div className="relative">
              <pre className="bg-slate-900 dark:bg-[#070B10] border border-transparent dark:border-[#1E2A38] text-slate-100 rounded-xl p-3 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {APPS_SCRIPT_SNIPPET}
              </pre>
              <button
                type="button"
                onClick={handleCopySnippet}
                className="absolute top-2 right-2 min-h-[30px] px-2.5 rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={appsScriptUrl}
                onChange={(e) => onChangeAppsScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                aria-label="Deployed Apps Script Web App URL"
                className="flex-1 min-h-[42px] px-3 rounded-lg border border-[#D8DEE8] dark:border-[#263447] bg-white dark:bg-[#0E151E] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F5C4D] dark:focus:border-[#2DD4BF]"
              />
              <button
                type="button"
                onClick={() => onFetchAppsScript(appsScriptUrl)}
                disabled={isLoading || !appsScriptUrl.trim()}
                className="min-h-[42px] px-4 rounded-lg bg-[#0F5C4D] dark:bg-[#0D9488] text-white text-xs font-medium hover:bg-[#0B4539] dark:hover:bg-[#0F766E] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                Fetch live
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6EBF2] dark:border-[#1E2A38] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Or connect via Google Sheets OAuth:
            </span>
            <GoogleSignInButton
              onClick={onGoogleSignIn}
              disabled={isLoading}
              label="Sign in with Google"
              className="w-full sm:w-auto"
            />
          </div>
        </div>
      )}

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
