import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Shift, StaffMember } from '../types/shifts';
import {
  addDays,
  calculateStaffHours,
  formatFullDate,
  formatHours,
  formatShortDayHeader,
  formatWeekRange,
  getWeekDays,
} from '../utils/shiftParser';

interface WeekViewProps {
  weekStartKey: string;
  todayKey: string;
  staff: StaffMember[];
  shifts: Shift[];
  onChangeWeek: (newWeekStart: string) => void;
  onJumpToday: () => void;
  onSelectShift: (shift: Shift, staffMember: StaffMember) => void;
  onOpenHoursTab: () => void;
}

export function WeekView({
  weekStartKey,
  todayKey,
  staff,
  shifts,
  onChangeWeek,
  onJumpToday,
  onSelectShift,
  onOpenHoursTab,
}: WeekViewProps) {
  const weekDays = useMemo(() => getWeekDays(weekStartKey), [weekStartKey]);
  const weekEndKey = weekDays[6];

  const shiftLookup = useMemo(() => {
    const map = new Map<string, Shift>();
    for (const s of shifts) {
      if (s.date >= weekStartKey && s.date <= weekEndKey) {
        map.set(`${s.staffId}__${s.date}`, s);
      }
    }
    return map;
  }, [shifts, weekStartKey, weekEndKey]);

  const weeklySummaries = useMemo(
    () =>
      calculateStaffHours(staff, shifts, {
        startDate: weekStartKey,
        endDate: weekEndKey,
      }),
    [staff, shifts, weekStartKey, weekEndKey]
  );

  const hoursByStaffId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of weeklySummaries) {
      map.set(item.staff.id, item.totalHours);
    }
    return map;
  }, [weeklySummaries]);

  const totalWeekHours = useMemo(
    () =>
      Math.round(
        weeklySummaries.reduce((sum, s) => sum + s.totalHours, 0) * 100
      ) / 100,
    [weeklySummaries]
  );

  const totalWeekShifts = useMemo(
    () => weeklySummaries.reduce((sum, s) => sum + s.shiftCount, 0),
    [weeklySummaries]
  );

  const isCurrentWeek = todayKey >= weekStartKey && todayKey <= weekEndKey;

  return (
    <section aria-label="Weekly shift schedule" className="space-y-4">
      {/* Period Navigation Bar */}
      <div className="flex items-center justify-between gap-2 px-1 sm:px-0">
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {formatWeekRange(weekStartKey)}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {formatHours(totalWeekHours)} total · {totalWeekShifts}{' '}
            {totalWeekShifts === 1 ? 'shift' : 'shifts'} · {staff.length} staff
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isCurrentWeek && (
            <button
              type="button"
              onClick={onJumpToday}
              className="min-h-[40px] sm:min-h-[36px] px-3 rounded-lg border border-[#D8DEE8] dark:border-[#243244] bg-white dark:bg-[#121923] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A2433] transition-colors whitespace-nowrap"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeWeek(addDays(weekStartKey, -7))}
            aria-label="Previous week"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg border border-[#E2E7F0] dark:border-[#243244] bg-white dark:bg-[#121923] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A2433] hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChangeWeek(addDays(weekStartKey, 7))}
            aria-label="Next week"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg border border-[#E2E7F0] dark:border-[#243244] bg-white dark:bg-[#121923] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A2433] hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* No-Scroll 7-Day Week Grid */}
      <div
        data-testid="week-grid"
        className="w-full bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
      >
        {/* Column Header Row: Staff + Mon..Sun */}
        <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] sm:grid-cols-[128px_repeat(7,minmax(0,1fr))] lg:grid-cols-[156px_repeat(7,minmax(0,1fr))] border-b border-[#E2E7F0] dark:border-[#1F2B3A] bg-[#F8FAFC] dark:bg-[#151E2A]">
          <div className="px-2 sm:px-3.5 py-2.5 flex items-end">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Staff
            </span>
          </div>

          {weekDays.map((dateKey) => {
            const info = formatShortDayHeader(dateKey);
            const isToday = dateKey === todayKey;
            const isWeekend =
              info.weekdayShort === 'Sat' || info.weekdayShort === 'Sun';
            return (
              <div
                key={dateKey}
                className={`px-0.5 sm:px-2 py-2 sm:py-2.5 text-center border-l border-[#E8EDF4] dark:border-[#1E2A38] ${
                  isToday
                    ? 'bg-[#E6F4F0]/80 dark:bg-[#0D322C]/75'
                    : isWeekend
                    ? 'bg-[#F3F6FA]/70 dark:bg-[#111924]'
                    : ''
                }`}
              >
                <div
                  className={`text-[10px] sm:text-xs font-medium leading-tight ${
                    isToday
                      ? 'text-[#0F5C4D] dark:text-[#2DD4BF]'
                      : isWeekend
                      ? 'text-slate-600 dark:text-slate-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span className="sm:hidden">{info.weekdayInitial}</span>
                  <span className="hidden sm:inline">{info.weekdayShort}</span>
                </div>
                <div
                  className={`mt-0.5 text-xs sm:text-sm font-semibold tabular-nums leading-tight ${
                    isToday
                      ? 'text-[#0F5C4D] dark:text-[#5EEAD4]'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {info.dayNum}
                  <span className="hidden md:inline text-xs font-normal text-slate-400 dark:text-slate-500 ml-1">
                    {info.monthShort}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Staff Rows */}
        {staff.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
            No staff shifts found in this spreadsheet yet.
          </div>
        ) : (
          <div className="divide-y divide-[#EAEFF5] dark:divide-[#1C2634]">
            {staff.map((member) => {
              const memberHours = hoursByStaffId.get(member.id) ?? 0;
              return (
                <div
                  key={member.id}
                  data-testid="week-staff-row"
                  className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] sm:grid-cols-[128px_repeat(7,minmax(0,1fr))] lg:grid-cols-[156px_repeat(7,minmax(0,1fr))] items-stretch"
                >
                  {/* Staff Name + Weekly Hours */}
                  <div className="px-2 sm:px-3.5 py-2 flex flex-col justify-center min-w-0 bg-white dark:bg-[#121923]">
                    <span
                      className="text-[11px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-tight"
                      title={member.name}
                    >
                      {member.name}
                    </span>
                    <span className="text-[10px] sm:text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      {formatHours(memberHours)}
                    </span>
                  </div>

                  {/* 7 Day Shift Cells */}
                  {weekDays.map((dateKey, dayIdx) => {
                    const shift = shiftLookup.get(`${member.id}__${dateKey}`);
                    const isToday = dateKey === todayKey;
                    const isWeekend = dayIdx >= 5;

                    const cellBg = isToday
                      ? 'bg-[#E6F4F0]/25 dark:bg-[#0D322C]/25'
                      : isWeekend
                      ? 'bg-[#FAFBFD] dark:bg-[#0F1620]'
                      : 'bg-white dark:bg-[#121923]';

                    if (!shift) {
                      return (
                        <div
                          key={dateKey}
                          className={`border-l border-[#EAEFF5] dark:border-[#1C2634] min-h-[48px] sm:min-h-[56px] flex items-center justify-center ${cellBg}`}
                        >
                          <span
                            className="text-[10px] text-slate-300 dark:text-slate-700 select-none"
                            aria-hidden="true"
                          >
                            –
                          </span>
                        </div>
                      );
                    }

                    const isSplit = shift.segments.length > 1;
                    return (
                      <div
                        key={dateKey}
                        className={`border-l border-[#EAEFF5] dark:border-[#1C2634] p-[2px] sm:p-1.5 flex items-stretch ${cellBg}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectShift(shift, member)}
                          aria-label={`${member.name}, ${formatFullDate(
                            dateKey
                          )}, ${shift.displayRange}, ${formatHours(shift.hours)}`}
                          className={`w-full min-h-[44px] rounded-md sm:rounded-lg border px-0.5 sm:px-2 py-1 flex flex-col items-center justify-center text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F5C4D] dark:focus-visible:outline-[#2DD4BF] ${member.palette.bg} ${member.palette.text} ${member.palette.border} hover:brightness-[0.97] dark:hover:brightness-[1.12] active:scale-[0.98]`}
                        >
                          {/* Mobile compact 2-line stacked time: fits 44px column with zero horizontal scroll */}
                          <span className="sm:hidden flex flex-col items-center justify-center leading-[1.15] tabular-nums tracking-[-0.03em] w-full">
                            <span className="text-[10px] font-semibold truncate max-w-full">
                              {shift.startShort}
                            </span>
                            <span className="text-[9.5px] font-medium opacity-85 truncate max-w-full">
                              {shift.endShort}
                            </span>
                          </span>

                          {/* Tablet & Desktop full time string */}
                          <span className="hidden sm:flex flex-col items-center justify-center w-full">
                            <span className="text-[11px] lg:text-xs font-semibold tabular-nums leading-tight truncate max-w-full">
                              {shift.displayRange}
                            </span>
                            <span className="text-[10px] font-mono tabular-nums opacity-80 mt-0.5 leading-tight">
                              {formatHours(shift.hours)}
                              {isSplit
                                ? ' · split'
                                : shift.isCloseShift
                                ? ' · CLS'
                                : ''}
                            </span>
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty week notice when navigating outside dates present in spreadsheet */}
      {totalWeekShifts === 0 && staff.length > 0 && (
        <div className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl px-4 py-4 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          No shifts scheduled for this week. Use the arrows above to browse other weeks from the spreadsheet.
        </div>
      )}

      {/* Compact inline weekly hours strip */}
      {totalWeekShifts > 0 && (
        <div className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-white">
              Week hours:
            </span>
            {weeklySummaries
              .filter((s) => s.totalHours > 0)
              .map((item) => (
                <span key={item.staff.id} className="tabular-nums whitespace-nowrap">
                  <span className="text-slate-700 dark:text-slate-300">
                    {item.staff.shortName}
                  </span>{' '}
                  <span className="font-mono font-medium text-slate-900 dark:text-white">
                    {formatHours(item.totalHours)}
                  </span>
                </span>
              ))}
          </div>
          <button
            type="button"
            onClick={onOpenHoursTab}
            className="text-xs font-medium text-[#0F5C4D] dark:text-[#2DD4BF] hover:text-[#0B4539] dark:hover:text-[#5EEAD4] transition-colors whitespace-nowrap self-start sm:self-center min-h-[36px] flex items-center"
          >
            Full hours summary →
          </button>
        </div>
      )}
    </section>
  );
}
