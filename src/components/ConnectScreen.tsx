import { CalendarDays, Clock, Users } from 'lucide-react';
import { DataSourcePanel } from './DataSourcePanel';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandMark, ThemeToggle } from './ThemeToggle';
import type { DateOrder, TabParseStat } from '../types/shifts';

interface ConnectScreenProps {
  spreadsheetId: string;
  dateOrder: DateOrder;
  jsonpTabsInput: string;
  appsScriptUrl: string;
  isLoading: boolean;
  errorMessage: string | null;
  statusMessage: string | null;
  tabStats?: TabParseStat[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onChangeSpreadsheetId: (id: string) => void;
  onChangeDateOrder: (order: DateOrder) => void;
  onChangeJsonpTabsInput: (val: string) => void;
  onChangeAppsScriptUrl: (val: string) => void;
  onFetchJsonp: (tabsInput: string) => void;
  onImportFile: (file: File) => void;
  onFetchAppsScript: (url: string) => void;
  onGoogleSignIn: () => void;
  onUseSample: () => void;
}

export function ConnectScreen({
  spreadsheetId,
  dateOrder,
  jsonpTabsInput,
  appsScriptUrl,
  isLoading,
  errorMessage,
  statusMessage,
  tabStats,
  theme,
  onToggleTheme,
  onChangeSpreadsheetId,
  onChangeDateOrder,
  onChangeJsonpTabsInput,
  onChangeAppsScriptUrl,
  onFetchJsonp,
  onImportFile,
  onFetchAppsScript,
  onGoogleSignIn,
  onUseSample,
}: ConnectScreenProps) {
  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0B1016] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full pt-safe border-b border-[#E2E7F0] dark:border-[#1B2533] bg-white/95 dark:bg-[#101720]/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <div className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
            <BrandMark />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              RotaGrid
            </span>
          </div>

          <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Google Sheets Shift Calendar
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={onUseSample}
              className="text-xs font-medium text-[#0F5C4D] dark:text-[#2DD4BF] hover:text-[#0B4539] dark:hover:text-[#5EEAD4] transition-colors whitespace-nowrap shrink-0 min-h-[36px] px-2.5 rounded-lg hover:bg-[#E6F4F0]/60 dark:hover:bg-[#0D322C]/60"
            >
              Sample preview
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          {/* Primary connection card */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#0F5C4D] dark:text-[#2DD4BF]">
                Works with your browser session · no Gmail OAuth required
              </p>
              <h1
                className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.14]"
                style={{ textWrap: 'balance' }}
              >
                Every shift from your rota, formatted for a quick glance.
              </h1>
            </div>

            <div className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
              <DataSourcePanel
                spreadsheetId={spreadsheetId}
                dateOrder={dateOrder}
                jsonpTabsInput={jsonpTabsInput}
                appsScriptUrl={appsScriptUrl}
                isLoading={isLoading}
                errorMessage={errorMessage}
                statusMessage={statusMessage}
                tabStats={tabStats}
                defaultTab="xlsx"
                onChangeSpreadsheetId={onChangeSpreadsheetId}
                onChangeDateOrder={onChangeDateOrder}
                onChangeJsonpTabsInput={onChangeJsonpTabsInput}
                onChangeAppsScriptUrl={onChangeAppsScriptUrl}
                onFetchJsonp={onFetchJsonp}
                onImportFile={onImportFile}
                onFetchAppsScript={onFetchAppsScript}
                onGoogleSignIn={onGoogleSignIn}
              />
            </div>

            <div className="space-y-2.5">
              <PWAInstallButton variant="card" />
              <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Want to inspect the layout first?</span>
                <button
                  type="button"
                  onClick={onUseSample}
                  disabled={isLoading}
                  className="font-medium text-[#0F5C4D] dark:text-[#2DD4BF] hover:text-[#0B4539] dark:hover:text-[#5EEAD4] underline underline-offset-4 py-1"
                >
                  Preview with sample rota
                </button>
              </div>
            </div>
          </div>

          {/* Configured parsing rules column */}
          <div className="lg:col-span-5 bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl p-5 sm:p-6 space-y-5 lg:mt-16 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Configured parsing rules
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#E6F4F0] dark:bg-[#0D322C] text-[#0F5C4D] dark:text-[#2DD4BF] flex items-center justify-center shrink-0 mt-0.5">
                  <CalendarDays className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    No-scroll week grid
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    All seven days across the top and staff names on the left,
                    sized to fit mobile screens without horizontal scrolling.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#E8F0FC] dark:bg-[#132544] text-[#2859B8] dark:text-[#60A5FA] flex items-center justify-center shrink-0 mt-0.5">
                  <Users className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Filterable month calendar
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    Tick or untick any combination of team members. Non-staff rows
                    like EVENTS are excluded automatically.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FCF2E3] dark:bg-[#33220E] text-[#B46814] dark:text-[#F59E0B] flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Automatic close times &amp; hours
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    CLS resolves to 11:30pm Monday–Saturday and 11pm on Sunday,
                    powering exact per-person hour summaries across all pages.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
