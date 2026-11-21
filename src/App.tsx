import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CalendarDays,
  Clock,
  Columns3,
  Database,
  RefreshCw,
  X,
} from 'lucide-react';
import { ConnectScreen } from './components/ConnectScreen';
import { DataSourcePanel, type SourceTab } from './components/DataSourcePanel';
import { HoursSummaryView } from './components/HoursSummaryView';
import { MonthView } from './components/MonthView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ShiftDetailModal } from './components/ShiftDetailModal';
import { BrandMark, ThemeToggle } from './components/ThemeToggle';
import { WeekView } from './components/WeekView';
import { getSampleParsedData } from './data/sampleSheets';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
} from './services/googleAuth';
import {
  DEFAULT_SPREADSHEET_ID,
  fetchAllSpreadsheetPages,
  SheetsApiError,
} from './services/googleSheets';
import {
  fetchTabsViaAppsScript,
  fetchTabsViaGvizJsonp,
} from './services/gvizJsonp';
import type {
  DateOrder,
  ParsedSheetData,
  Shift,
  StaffMember,
  ViewMode,
} from './types/shifts';
import {
  getTodayKey,
  getWeekStart,
  parseDateKey,
  parseSpreadsheetTabs,
  pickInitialDate,
  STAFF_PALETTES,
} from './utils/shiftParser';
import { parseWorkbookBuffer } from './utils/xlsxImport';

const STORAGE_CONFIG_KEY = 'rotagrid_config_v2';
const STORAGE_CACHE_KEY = 'rotagrid_cached_rota_v1';
const STORAGE_THEME_KEY = 'rotagrid_theme';

type DataSourceMode = 'jsonp' | 'xlsx' | 'appsscript' | 'oauth' | 'sample';
type ThemeMode = 'light' | 'dark';

interface SavedConfig {
  spreadsheetId: string;
  dateOrder: DateOrder;
  jsonpTabsInput: string;
  appsScriptUrl: string;
  lastSourceMode?: DataSourceMode;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function isAutostartPreview(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' || params.get('demo') === '1';
}

function loadSavedConfig(): SavedConfig {
  const defaults: SavedConfig = {
    spreadsheetId: DEFAULT_SPREADSHEET_ID,
    dateOrder: 'DMY',
    jsonpTabsInput: '',
    appsScriptUrl: '',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedConfig>;
    return {
      spreadsheetId: parsed.spreadsheetId || DEFAULT_SPREADSHEET_ID,
      dateOrder: parsed.dateOrder === 'MDY' ? 'MDY' : 'DMY',
      jsonpTabsInput: parsed.jsonpTabsInput || '',
      appsScriptUrl: parsed.appsScriptUrl || '',
      lastSourceMode: parsed.lastSourceMode,
    };
  } catch {
    return defaults;
  }
}

function hydrateStaffPalettes(data: ParsedSheetData): ParsedSheetData {
  return {
    ...data,
    staff: data.staff.map((member, index) => ({
      ...member,
      palette: STAFF_PALETTES[index % STAFF_PALETTES.length],
    })),
  };
}

function loadCachedRota(): { data: ParsedSheetData; mode: DataSourceMode } | null {
  if (typeof window === 'undefined' || isAutostartPreview()) return null;
  try {
    const raw = localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      data?: ParsedSheetData;
      mode?: DataSourceMode;
    };
    if (parsed?.data && Array.isArray(parsed.data.shifts) && parsed.data.shifts.length > 0) {
      return {
        data: hydrateStaffPalettes(parsed.data),
        mode: parsed.mode || 'xlsx',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveCachedRota(data: ParsedSheetData, mode: DataSourceMode): void {
  if (typeof window === 'undefined' || mode === 'sample') return;
  try {
    localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify({ data, mode }));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const initialConfig = useMemo(() => loadSavedConfig(), []);
  const initialCached = useMemo(() => loadCachedRota(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  const [spreadsheetId, setSpreadsheetId] = useState<string>(
    initialConfig.spreadsheetId
  );
  const [dateOrder, setDateOrder] = useState<DateOrder>(initialConfig.dateOrder);
  const [jsonpTabsInput, setJsonpTabsInput] = useState<string>(
    initialConfig.jsonpTabsInput
  );
  const [appsScriptUrl, setAppsScriptUrl] = useState<string>(
    initialConfig.appsScriptUrl
  );

  const [sourceMode, setSourceMode] = useState<DataSourceMode>(() => {
    if (isAutostartPreview()) return 'sample';
    if (initialCached) return initialCached.mode;
    return 'xlsx';
  });

  const [sheetData, setSheetData] = useState<ParsedSheetData | null>(() => {
    if (isAutostartPreview()) return getSampleParsedData();
    if (initialCached) return initialCached.data;
    return null;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [, setUser] = useState<User | null>(null);

  const [activeView, setActiveView] = useState<ViewMode>('week');
  const [weekStartKey, setWeekStartKey] = useState<string>(() => {
    const initialShifts = isAutostartPreview()
      ? getSampleParsedData().shifts
      : initialCached?.data.shifts ?? [];
    if (initialShifts.length > 0) {
      return getWeekStart(pickInitialDate(initialShifts, todayKey));
    }
    return getWeekStart(todayKey);
  });

  const [monthCursor, setMonthCursor] = useState<{ year: number; month: number }>(
    () => {
      const initialShifts = isAutostartPreview()
        ? getSampleParsedData().shifts
        : initialCached?.data.shifts ?? [];
      const anchor =
        initialShifts.length > 0
          ? pickInitialDate(initialShifts, todayKey)
          : todayKey;
      const p = parseDateKey(anchor);
      return { year: p.year, month: p.month };
    }
  );

  const [selectedStaffIds, setSelectedStaffIds] = useState<Set<string>>(() => {
    const initialStaff = isAutostartPreview()
      ? getSampleParsedData().staff
      : initialCached?.data.staff ?? [];
    return new Set(initialStaff.map((s) => s.id));
  });

  const [inspectedShift, setInspectedShift] = useState<{
    shift: Shift;
    staffMember: StaffMember;
  } | null>(null);

  // Sync dark mode class on <html>, status bar theme-color, and persist preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        theme === 'dark' ? '#0B1016' : '#0F5C4D'
      );
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Persist non-secret user configuration
  useEffect(() => {
    try {
      const cfg: SavedConfig = {
        spreadsheetId,
        dateOrder,
        jsonpTabsInput,
        appsScriptUrl,
        lastSourceMode: sourceMode,
      };
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(cfg));
    } catch {
      // Ignore storage errors
    }
  }, [spreadsheetId, dateOrder, jsonpTabsInput, appsScriptUrl, sourceMode]);

  // Keep Firebase Auth state listener wired for optional OAuth flow
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser) => setUser(signedInUser),
      () => setUser(null)
    );
    return () => unsubscribe();
  }, []);

  const applyParsedData = useCallback(
    (parsed: ParsedSheetData, mode: DataSourceMode, resetNavigation: boolean) => {
      const hydrated = hydrateStaffPalettes(parsed);
      setSheetData(hydrated);
      setSourceMode(mode);
      saveCachedRota(hydrated, mode);

      setSelectedStaffIds((prev) => {
        if (prev.size === 0 || resetNavigation) {
          return new Set(hydrated.staff.map((s) => s.id));
        }
        const validIds = new Set(hydrated.staff.map((s) => s.id));
        const kept = new Set(Array.from(prev).filter((id) => validIds.has(id)));
        return kept.size > 0 ? kept : validIds;
      });

      if (resetNavigation) {
        const anchor = pickInitialDate(hydrated.shifts, todayKey);
        setWeekStartKey(getWeekStart(anchor));
        const parsedAnchor = parseDateKey(anchor);
        setMonthCursor({ year: parsedAnchor.year, month: parsedAnchor.month });
      }
    },
    [todayKey]
  );

  // 1. Live No-Login JSONP Sync (uses browser Google cookies / public link via gviz/tq)
  const handleFetchJsonp = useCallback(
    async (tabsStr: string, silentOnError: boolean = false) => {
      setIsLoading(true);
      if (!silentOnError) {
        setErrorMessage(null);
        setStatusMessage(null);
      }

      try {
        const targets = tabsStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const { tabs } = await fetchTabsViaGvizJsonp(spreadsheetId, targets);
        const parsed = parseSpreadsheetTabs(
          'Google Sheet Rota',
          tabs,
          new Date().getFullYear(),
          dateOrder
        );

        if (parsed.shifts.length === 0) {
          if (!silentOnError) {
            setErrorMessage(
              `Connected to ${tabs.length} page(s), but found 0 shift times. Try switching Date format (UK vs US) or use the 1-click All Tabs (.xlsx) option.`
            );
          }
          return;
        }

        applyParsedData(parsed, 'jsonp', !sheetData);
        setStatusMessage(
          `Synced ${parsed.shifts.length} shifts across ${parsed.parsedSheetCount} ${
            parsed.parsedSheetCount === 1 ? 'page' : 'pages'
          }.`
        );
        setSourceModalOpen(false);
      } catch (err) {
        if (!silentOnError) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Could not pull sheet via browser session. Try the 1-click All Tabs (.xlsx) option.'
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [spreadsheetId, dateOrder, applyParsedData, sheetData]
  );

  // 2. 1-Click Direct Export All Pages (.xlsx / .csv) local import
  const handleImportFile = useCallback(
    async (file: File) => {
      setIsLoading(true);
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        const buffer = await file.arrayBuffer();
        const parsed = parseWorkbookBuffer(buffer, file.name, dateOrder);
        if (parsed.shifts.length === 0) {
          setErrorMessage(
            `Read ${parsed.sheetTitles.length} page(s) in "${file.name}", but found 0 shift times. Try switching Date format (UK vs US).`
          );
          return;
        }
        applyParsedData(parsed, 'xlsx', true);
        setStatusMessage(
          `Imported ${parsed.shifts.length} shifts from ${parsed.parsedSheetCount} ${
            parsed.parsedSheetCount === 1 ? 'page' : 'pages'
          }.`
        );
        setSourceModalOpen(false);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? `Could not read "${file.name}": ${err.message}`
            : `Could not read "${file.name}".`
        );
      } finally {
        setIsLoading(false);
      }
    },
    [dateOrder, applyParsedData]
  );

  // 3. Apps Script Web App live sync (all pages on private sheet)
  const handleFetchAppsScript = useCallback(
    async (url: string) => {
      setIsLoading(true);
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        const { title, tabs } = await fetchTabsViaAppsScript(url);
        const parsed = parseSpreadsheetTabs(
          title,
          tabs,
          new Date().getFullYear(),
          dateOrder
        );
        if (parsed.shifts.length === 0) {
          setErrorMessage(
            `Loaded ${tabs.length} page(s) from Apps Script, but found 0 shifts. Check Date format (UK vs US).`
          );
          return;
        }
        applyParsedData(parsed, 'appsscript', !sheetData);
        setStatusMessage(
          `Synced ${parsed.shifts.length} shifts from ${parsed.parsedSheetCount} pages.`
        );
        setSourceModalOpen(false);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Apps Script fetch failed. Confirm deployment access is set to "Anyone".'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [dateOrder, applyParsedData, sheetData]
  );

  // 4. Optional Google Sheets OAuth live sync
  const handleGoogleSignIn = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { user: signedInUser, accessToken } = await googleSignIn();
      setUser(signedInUser);
      const parsed = await fetchAllSpreadsheetPages(
        accessToken,
        spreadsheetId,
        dateOrder
      );
      applyParsedData(parsed, 'oauth', true);
      setStatusMessage(
        `Synced ${parsed.shifts.length} shifts from ${parsed.parsedSheetCount} pages.`
      );
      setSourceModalOpen(false);
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        clearCachedToken();
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Use Live (No Login) or All Tabs (.xlsx) instead.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [spreadsheetId, dateOrder, applyParsedData]);

  // Header Refresh / Sources primary action
  const handleQuickRefresh = async () => {
    if (sourceMode === 'jsonp') {
      await handleFetchJsonp(jsonpTabsInput, false);
    } else if (sourceMode === 'appsscript' && appsScriptUrl.trim()) {
      await handleFetchAppsScript(appsScriptUrl);
    } else if (sourceMode === 'oauth') {
      const token = getAccessToken();
      if (token) {
        setIsLoading(true);
        try {
          const parsed = await fetchAllSpreadsheetPages(
            token,
            spreadsheetId,
            dateOrder
          );
          applyParsedData(parsed, 'oauth', false);
        } catch {
          setSourceModalOpen(true);
        } finally {
          setIsLoading(false);
        }
      } else {
        setSourceModalOpen(true);
      }
    } else {
      setSourceModalOpen(true);
    }
  };

  const handleUseSample = () => {
    const sample = getSampleParsedData();
    setErrorMessage(null);
    setStatusMessage(null);
    applyParsedData(sample, 'sample', true);
    setSourceModalOpen(false);
  };

  const handleToggleStaff = (staffId: string) => {
    setSelectedStaffIds((prev) => {
      const next = new Set(prev);
      if (next.has(staffId)) next.delete(staffId);
      else next.add(staffId);
      return next;
    });
  };

  const handleSelectAllStaff = () => {
    if (!sheetData) return;
    setSelectedStaffIds(new Set(sheetData.staff.map((s) => s.id)));
  };

  const handleClearAllStaff = () => {
    setSelectedStaffIds(new Set());
  };

  const handleJumpToday = () => {
    setWeekStartKey(getWeekStart(todayKey));
    const p = parseDateKey(todayKey);
    setMonthCursor({ year: p.year, month: p.month });
  };

  const defaultSourceTab: SourceTab =
    sourceMode === 'jsonp'
      ? 'jsonp'
      : sourceMode === 'appsscript' || sourceMode === 'oauth'
      ? 'appsscript'
      : 'xlsx';

  // Show Connect screen when no schedule is loaded yet
  if (!sheetData) {
    return (
      <>
        <ConnectScreen
          spreadsheetId={spreadsheetId}
          dateOrder={dateOrder}
          jsonpTabsInput={jsonpTabsInput}
          appsScriptUrl={appsScriptUrl}
          isLoading={isLoading}
          errorMessage={errorMessage}
          statusMessage={statusMessage}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onChangeSpreadsheetId={setSpreadsheetId}
          onChangeDateOrder={setDateOrder}
          onChangeJsonpTabsInput={setJsonpTabsInput}
          onChangeAppsScriptUrl={setAppsScriptUrl}
          onFetchJsonp={(tabs) => void handleFetchJsonp(tabs, false)}
          onImportFile={(file) => void handleImportFile(file)}
          onFetchAppsScript={(url) => void handleFetchAppsScript(url)}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onUseSample={handleUseSample}
        />
        <OfflineIndicator />
      </>
    );
  }

  const canDirectRefresh =
    sourceMode === 'jsonp' ||
    (sourceMode === 'appsscript' && Boolean(appsScriptUrl.trim())) ||
    sourceMode === 'oauth';

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0B1016] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Sticky Top Header: 48px mobile / 56px desktop, clean 3-zone contract */}
      <header className="sticky top-0 z-30 pt-safe bg-white/95 dark:bg-[#101720]/95 backdrop-blur-md border-b border-[#E2E7F0] dark:border-[#1B2533]">
        <div className="max-w-7xl mx-auto h-12 sm:h-14 px-3 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('week')}
            className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C4D] dark:focus-visible:outline-[#2DD4BF] rounded"
          >
            <BrandMark />
            <span>RotaGrid</span>
          </button>

          {/* Zone 2: Clean Desktop Text Navigation */}
          <nav
            aria-label="Primary views"
            className="hidden sm:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'week', label: 'Week' },
                { id: 'month', label: 'Month' },
                { id: 'hours', label: 'Hours' },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative h-14 flex items-center whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#0F5C4D] dark:text-[#2DD4BF] font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F5C4D] dark:bg-[#2DD4BF] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Single Primary Contextual Action */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
            {canDirectRefresh ? (
              <button
                type="button"
                onClick={() => void handleQuickRefresh()}
                disabled={isLoading}
                className="min-h-[36px] px-3 sm:px-3.5 rounded-lg bg-[#0F5C4D] dark:bg-[#0D9488] text-white text-xs font-medium hover:bg-[#0B4539] dark:hover:bg-[#0F766E] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isLoading ? 'Syncing…' : 'Sync'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSourceModalOpen(true)}
                className="min-h-[36px] px-3 sm:px-3.5 rounded-lg bg-[#0F5C4D] dark:bg-[#0D9488] text-white text-xs font-medium hover:bg-[#0B4539] dark:hover:bg-[#0F766E] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sourceMode === 'sample' ? 'Load sheet' : 'Update sheet'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-6 pt-3 sm:pt-6 pb-20 sm:pb-12">
        {/* Quiet inline spreadsheet source metadata bar */}
        <div className="flex items-center justify-between gap-3 px-1 sm:px-0 mb-3 sm:mb-5 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
              {sheetData.spreadsheetTitle}
            </span>
            <span className="text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {sheetData.parsedSheetCount}{' '}
              {sheetData.parsedSheetCount === 1 ? 'page' : 'pages'}
            </span>
            {sourceMode === 'sample' && (
              <span className="hidden sm:inline-flex items-center gap-2 shrink-0">
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#0F5C4D] dark:text-[#2DD4BF] font-medium whitespace-nowrap">
                  Sample preview
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton variant="inline" />
            <button
              type="button"
              onClick={() => setSourceModalOpen(true)}
              className="text-[#0F5C4D] dark:text-[#2DD4BF] hover:text-[#0B4539] dark:hover:text-[#5EEAD4] font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Data source
            </button>
          </div>
        </div>

        {/* Inline Error Alert */}
        {errorMessage && !sourceModalOpen && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-[#FDF2F2] dark:bg-[#38171A] border border-[#F3C6C6] dark:border-[#63262C] px-4 py-3 text-xs sm:text-sm text-[#8C2B27] dark:text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setSourceModalOpen(true)}
              className="font-semibold underline underline-offset-2 whitespace-nowrap"
            >
              Open data source
            </button>
          </div>
        )}

        {activeView === 'week' && (
          <WeekView
            weekStartKey={weekStartKey}
            todayKey={todayKey}
            staff={sheetData.staff}
            shifts={sheetData.shifts}
            onChangeWeek={setWeekStartKey}
            onJumpToday={handleJumpToday}
            onSelectShift={(shift, staffMember) =>
              setInspectedShift({ shift, staffMember })
            }
            onOpenHoursTab={() => setActiveView('hours')}
          />
        )}

        {activeView === 'month' && (
          <MonthView
            year={monthCursor.year}
            month={monthCursor.month}
            todayKey={todayKey}
            staff={sheetData.staff}
            shifts={sheetData.shifts}
            selectedStaffIds={selectedStaffIds}
            onToggleStaff={handleToggleStaff}
            onSelectAllStaff={handleSelectAllStaff}
            onClearAllStaff={handleClearAllStaff}
            onChangeMonth={(year, month) => setMonthCursor({ year, month })}
            onJumpToday={handleJumpToday}
            onSelectShift={(shift, staffMember) =>
              setInspectedShift({ shift, staffMember })
            }
          />
        )}

        {activeView === 'hours' && (
          <HoursSummaryView
            staff={sheetData.staff}
            shifts={sheetData.shifts}
            weekStartKey={weekStartKey}
            monthYear={monthCursor.year}
            monthNumber={monthCursor.month}
            parsedSheetCount={sheetData.parsedSheetCount}
            onSelectShift={(shift, staffMember) =>
              setInspectedShift({ shift, staffMember })
            }
          />
        )}
      </main>

      {/* Fixed Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile view navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#101720]/95 backdrop-blur-md border-t border-[#E2E7F0] dark:border-[#1B2533] pb-safe"
      >
        <div className="grid grid-cols-3 h-14">
          {(
            [
              { id: 'week', label: 'Week', Icon: Columns3 },
              { id: 'month', label: 'Month', Icon: CalendarDays },
              { id: 'hours', label: 'Hours', Icon: Clock },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-[#0F5C4D] dark:text-[#2DD4BF]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={active ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Data Source Modal / Bottom Sheet */}
      {sourceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[3px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="data-source-modal-title"
          onClick={() => setSourceModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#121923] rounded-t-3xl sm:rounded-2xl border border-[#E2E7F0] dark:border-[#243244] shadow-xl p-5 sm:p-6 pb-8 sm:pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-[#EAEFF5] dark:border-[#1C2634]">
              <h2
                id="data-source-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Spreadsheet data source
              </h2>
              <button
                type="button"
                onClick={() => setSourceModalOpen(false)}
                aria-label="Close data source panel"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1B2635] transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <DataSourcePanel
              spreadsheetId={spreadsheetId}
              dateOrder={dateOrder}
              jsonpTabsInput={jsonpTabsInput}
              appsScriptUrl={appsScriptUrl}
              isLoading={isLoading}
              errorMessage={errorMessage}
              statusMessage={statusMessage}
              tabStats={sheetData.tabStats}
              defaultTab={defaultSourceTab}
              onChangeSpreadsheetId={setSpreadsheetId}
              onChangeDateOrder={setDateOrder}
              onChangeJsonpTabsInput={setJsonpTabsInput}
              onChangeAppsScriptUrl={setAppsScriptUrl}
              onFetchJsonp={(tabs) => void handleFetchJsonp(tabs, false)}
              onImportFile={(file) => void handleImportFile(file)}
              onFetchAppsScript={(url) => void handleFetchAppsScript(url)}
              onGoogleSignIn={() => void handleGoogleSignIn()}
            />
          </div>
        </div>
      )}

      {/* Shift Detail Sheet / Modal */}
      <ShiftDetailModal
        shift={inspectedShift?.shift ?? null}
        staffMember={inspectedShift?.staffMember ?? null}
        onClose={() => setInspectedShift(null)}
      />

      {/* Offline Status Banner */}
      <OfflineIndicator />
    </div>
  );
}
