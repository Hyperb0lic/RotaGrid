import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { HoursScope, Shift, StaffMember } from '../types/shifts';
import {
  addDays,
  calculateStaffHours,
  formatFullDate,
  formatHours,
  formatHoursLong,
  formatMonthTitle,
  formatWeekRange,
  getActiveStaffForRange,
  makeDateKey,
  pad2,
} from '../utils/shiftParser';

interface HoursSummaryViewProps {
  staff: StaffMember[];
  shifts: Shift[];
  weekStartKey: string;
  monthYear: number;
  monthNumber: number;
  parsedSheetCount: number;
  onSelectShift: (shift: Shift, staffMember: StaffMember) => void;
}

export function HoursSummaryView({
  staff,
  shifts,
  weekStartKey,
  monthYear,
  monthNumber,
  parsedSheetCount,
  onSelectShift,
}: HoursSummaryViewProps) {
  const [scope, setScope] = useState<HoursScope>('all');
  const [expandedStaffId, setExpandedStaffId] = useState<string | null>(null);

  const dateFilter = useMemo(() => {
    if (scope === 'week') {
      return {
        startDate: weekStartKey,
        endDate: addDays(weekStartKey, 6),
        label: `Week of ${formatWeekRange(weekStartKey)}`,
      };
    }
    if (scope === 'month') {
      const daysInMonth = new Date(Date.UTC(monthYear, monthNumber, 0)).getUTCDate();
      return {
        startDate: makeDateKey(monthYear, monthNumber, 1),
        endDate: `${monthYear}-${pad2(monthNumber)}-${pad2(daysInMonth)}`,
        label: formatMonthTitle(monthYear, monthNumber),
      };
    }
    return {
      startDate: undefined,
      endDate: undefined,
      label: `All ${parsedSheetCount} spreadsheet ${
        parsedSheetCount === 1 ? 'page' : 'pages'
      }`,
    };
  }, [scope, weekStartKey, monthYear, monthNumber, parsedSheetCount]);

  const activeStaffForScope = useMemo(
    () =>
      getActiveStaffForRange(
        staff,
        shifts,
        dateFilter.startDate,
        dateFilter.endDate
      ),
    [staff, shifts, dateFilter.startDate, dateFilter.endDate]
  );

  const summaries = useMemo(
    () =>
      calculateStaffHours(activeStaffForScope, shifts, {
        startDate: dateFilter.startDate,
        endDate: dateFilter.endDate,
      }),
    [activeStaffForScope, shifts, dateFilter.startDate, dateFilter.endDate]
  );

  const totalTeamHours = useMemo(
    () =>
      Math.round(summaries.reduce((acc, s) => acc + s.totalHours, 0) * 100) /
      100,
    [summaries]
  );

  const totalShifts = useMemo(
    () => summaries.reduce((acc, s) => acc + s.shiftCount, 0),
    [summaries]
  );

  const activeStaffCount = useMemo(
    () => summaries.filter((s) => s.shiftCount > 0).length,
    [summaries]
  );

  const maxStaffHours = useMemo(
    () => Math.max(...summaries.map((s) => s.totalHours), 1),
    [summaries]
  );

  return (
    <section aria-label="Staff hours summary" className="space-y-5">
      {/* Header + Scope Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1 sm:px-0">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Hours worked
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {dateFilter.label}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Hours summary range"
          className="inline-flex items-center p-1 bg-[#E8EDF4] dark:bg-[#121923] border border-transparent dark:border-[#1F2B3A] rounded-xl self-start sm:self-auto"
        >
          {(
            [
              { id: 'week', label: 'This Week' },
              { id: 'month', label: 'This Month' },
              { id: 'all', label: 'All Pages' },
            ] as const
          ).map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScope(tab.id)}
                className={`min-h-[36px] px-3 sm:px-4 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#1E2A3A] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial KPI Strip */}
      <div className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl grid grid-cols-3 divide-x divide-[#EAEFF5] dark:divide-[#1C2634] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
        <div className="px-3.5 sm:px-6 py-4">
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Total hours
          </p>
          <p
            data-testid="total-team-hours"
            className="font-display text-xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1"
          >
            {formatHours(totalTeamHours)}
          </p>
        </div>

        <div className="px-3.5 sm:px-6 py-4">
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Shifts
          </p>
          <p className="font-display text-xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {totalShifts}
          </p>
        </div>

        <div className="px-3.5 sm:px-6 py-4">
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Active staff
          </p>
          <p className="font-display text-xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {activeStaffCount}
          </p>
        </div>
      </div>

      {/* Per-Staff Breakdown List */}
      <div
        data-testid="hours-staff-list"
        className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl overflow-hidden divide-y divide-[#EAEFF5] dark:divide-[#1C2634] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
      >
        {summaries.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
            No staff hours recorded for this period.
          </div>
        ) : (
          summaries.map((item) => {
            const isExpanded = expandedStaffId === item.staff.id;
            const widthPct =
              item.totalHours > 0
                ? Math.max(4, Math.round((item.totalHours / maxStaffHours) * 100))
                : 0;

            return (
              <div key={item.staff.id}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedStaffId(isExpanded ? null : item.staff.id)
                  }
                  aria-expanded={isExpanded}
                  className="w-full px-4 sm:px-6 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-[#16202D] transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F5C4D] dark:focus-visible:outline-[#2DD4BF]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold shrink-0 ${item.staff.palette.bg} ${item.staff.palette.text} ${item.staff.palette.border}`}
                        aria-hidden="true"
                      >
                        {item.staff.initials}
                      </span>
                      <div className="min-w-0">
                        <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 block truncate">
                          {item.staff.name}
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {item.shiftCount}{' '}
                          {item.shiftCount === 1 ? 'shift' : 'shifts'}
                          {item.shiftCount > 0 && (
                            <>
                              {' · '}avg {formatHours(item.averageHours)}
                              {item.closeShiftCount > 0
                                ? ` · ${item.closeShiftCount} close`
                                : ''}
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-base sm:text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatHoursLong(item.totalHours)}
                      </span>
                      {isExpanded ? (
                        <ChevronUp
                          className="w-4 h-4 text-slate-400 dark:text-slate-500"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronDown
                          className="w-4 h-4 text-slate-400 dark:text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>

                  {/* Proportional Hours Bar */}
                  <div className="mt-3 h-1.5 w-full bg-[#EAEFF5] dark:bg-[#1C2634] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.staff.palette.bar}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>

                {/* Expanded Individual Shift Log */}
                {isExpanded && (
                  <div className="px-4 sm:px-6 pb-4 pt-1 bg-[#F8FAFC] dark:bg-[#0E151E] border-t border-[#EAEFF5] dark:border-[#1C2634]">
                    {item.shifts.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                        No shifts worked in this period.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E2E7F0]/70 dark:divide-[#1C2634]">
                        {item.shifts.map((shift) => (
                          <button
                            key={shift.id}
                            type="button"
                            onClick={() => onSelectShift(shift, item.staff)}
                            className="w-full min-h-[44px] py-2 flex items-center justify-between gap-3 text-left hover:bg-white dark:hover:bg-[#151E2A] px-2 -mx-2 rounded-lg transition-colors"
                          >
                            <div className="min-w-0">
                              <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 block truncate">
                                {formatFullDate(shift.date)}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {shift.sheetTitle}
                                {shift.isCloseShift ? ' · CLS' : ''}
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs sm:text-sm font-mono font-medium tabular-nums text-slate-900 dark:text-white block">
                                {shift.displayRange}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-[#0F5C4D] dark:text-[#2DD4BF]">
                                {formatHours(shift.hours)}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Quiet close-time reference note */}
      <p className="text-xs text-slate-500 dark:text-slate-400 px-1 sm:px-0">
        Close shifts (CLS) are calculated at 11:30pm Mon–Sat and 11pm Sun. Non-staff rows such as EVENTS are excluded from all totals.
      </p>
    </section>
  );
}
