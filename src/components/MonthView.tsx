import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import type { Shift, StaffMember } from '../types/shifts';
import {
  calculateStaffHours,
  formatFullDate,
  formatHours,
  formatMonthTitle,
  getActiveStaffForRange,
  getMonthGridDays,
  makeDateKey,
  pad2,
} from '../utils/shiftParser';

interface MonthViewProps {
  year: number;
  month: number; // 1..12
  todayKey: string;
  staff: StaffMember[];
  shifts: Shift[];
  selectedStaffIds: Set<string>;
  onToggleStaff: (staffId: string) => void;
  onSelectAllStaff: () => void;
  onClearAllStaff: () => void;
  onChangeMonth: (year: number, month: number) => void;
  onJumpToday: () => void;
  onSelectShift: (shift: Shift, staffMember: StaffMember) => void;
}

const WEEKDAY_HEADERS = [
  { short: 'Mon', initial: 'M' },
  { short: 'Tue', initial: 'T' },
  { short: 'Wed', initial: 'W' },
  { short: 'Thu', initial: 'T' },
  { short: 'Fri', initial: 'F' },
  { short: 'Sat', initial: 'S' },
  { short: 'Sun', initial: 'S' },
];

export function MonthView({
  year,
  month,
  todayKey,
  staff,
  shifts,
  selectedStaffIds,
  onToggleStaff,
  onSelectAllStaff,
  onClearAllStaff,
  onChangeMonth,
  onJumpToday,
  onSelectShift,
}: MonthViewProps) {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const gridCells = useMemo(() => getMonthGridDays(year, month), [year, month]);

  const monthStart = makeDateKey(year, month, 1);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthEnd = `${year}-${pad2(month)}-${pad2(daysInMonth)}`;

  const monthStaff = useMemo(
    () => getActiveStaffForRange(staff, shifts, monthStart, monthEnd),
    [staff, shifts, monthStart, monthEnd]
  );

  const staffById = useMemo(() => {
    const map = new Map<string, StaffMember>();
    for (const m of staff) map.set(m.id, m);
    return map;
  }, [staff]);

  const defaultSelectedDay = useMemo(() => {
    if (todayKey >= monthStart && todayKey <= monthEnd) return todayKey;
    const firstWithShift = shifts.find(
      (s) =>
        s.date >= monthStart &&
        s.date <= monthEnd &&
        selectedStaffIds.has(s.staffId)
    );
    return firstWithShift?.date ?? monthStart;
  }, [todayKey, monthStart, monthEnd, shifts, selectedStaffIds]);

  const [activeDayKey, setActiveDayKey] = useState<string>(defaultSelectedDay);

  const effectiveDayKey =
    activeDayKey >= monthStart && activeDayKey <= monthEnd
      ? activeDayKey
      : defaultSelectedDay;

  const shiftsByDate = useMemo(() => {
    const map = new Map<string, Shift[]>();
    const minGridDate = gridCells[0]?.dateKey ?? monthStart;
    const maxGridDate = gridCells[gridCells.length - 1]?.dateKey ?? monthEnd;

    for (const s of shifts) {
      if (s.date < minGridDate || s.date > maxGridDate) continue;
      if (!selectedStaffIds.has(s.staffId)) continue;
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [shifts, gridCells, monthStart, monthEnd, selectedStaffIds]);

  const monthHoursByStaff = useMemo(() => {
    const summaries = calculateStaffHours(monthStaff, shifts, {
      startDate: monthStart,
      endDate: monthEnd,
    });
    const map = new Map<string, number>();
    for (const s of summaries) map.set(s.staff.id, s.totalHours);
    return map;
  }, [monthStaff, shifts, monthStart, monthEnd]);

  const activeDayShifts = shiftsByDate.get(effectiveDayKey) ?? [];

  const handlePrevMonth = () => {
    if (month === 1) onChangeMonth(year - 1, 12);
    else onChangeMonth(year, month - 1);
  };

  const handleNextMonth = () => {
    if (month === 12) onChangeMonth(year + 1, 1);
    else onChangeMonth(year, month + 1);
  };

  const isCurrentMonth = todayKey >= monthStart && todayKey <= monthEnd;
  const selectedCount = useMemo(
    () => monthStaff.filter((m) => selectedStaffIds.has(m.id)).length,
    [monthStaff, selectedStaffIds]
  );

  const renderStaffChecklist = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white">
          Show staff ({selectedCount}/{monthStaff.length})
        </span>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={onSelectAllStaff}
            className="text-[#0F5C4D] dark:text-[#2DD4BF] hover:text-[#0B4539] dark:hover:text-[#5EEAD4] font-medium whitespace-nowrap min-h-[32px] px-1"
          >
            All
          </button>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            /
          </span>
          <button
            type="button"
            onClick={onClearAllStaff}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium whitespace-nowrap min-h-[32px] px-1"
          >
            None
          </button>
        </div>
      </div>

      {monthStaff.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No staff scheduled this month.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
          {monthStaff.map((member) => {
          const checked = selectedStaffIds.has(member.id);
          const hrs = monthHoursByStaff.get(member.id) ?? 0;
          return (
            <label
              key={member.id}
              className={`flex items-center justify-between gap-2 min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors select-none ${
                checked
                  ? 'bg-[#F1F5F9] dark:bg-[#1A2433] text-slate-900 dark:text-slate-100'
                  : 'bg-transparent text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-[#17202D] hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleStaff(member.id)}
                  className="w-4 h-4 rounded accent-[#0F5C4D] dark:accent-[#2DD4BF] shrink-0 cursor-pointer"
                />
                <span
                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: member.palette.swatch }}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-medium truncate">
                  {member.name}
                </span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {formatHours(hrs)}
              </span>
            </label>
          );
          })}
        </div>
      )}
    </div>
  );

  return (
    <section aria-label="Monthly shift calendar" className="space-y-4">
      {/* Month Header & Navigation */}
      <div className="flex items-center justify-between gap-2 px-1 sm:px-0">
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {formatMonthTitle(year, month)}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {monthStaff.length === 0
              ? 'No shifts scheduled this month'
              : `Showing ${selectedCount} of ${monthStaff.length} staff`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isCurrentMonth && (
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
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg border border-[#E2E7F0] dark:border-[#243244] bg-white dark:bg-[#121923] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A2433] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg border border-[#E2E7F0] dark:border-[#243244] bg-white dark:bg-[#121923] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A2433] transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Collapsible Staff Filter */}
      <div className="lg:hidden bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <button
          type="button"
          onClick={() => setMobileFilterOpen((o) => !o)}
          aria-expanded={mobileFilterOpen}
          className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-[#17202D] transition-colors"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <SlidersHorizontal
              className="w-4 h-4 text-[#0F5C4D] dark:text-[#2DD4BF]"
              aria-hidden="true"
            />
            Filter staff ({selectedCount} of {monthStaff.length} selected)
          </span>
          {mobileFilterOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          )}
        </button>

        {mobileFilterOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-[#EAEFF5] dark:border-[#1C2634]">
            {renderStaffChecklist()}
          </div>
        )}
      </div>

      {/* Main 2-Column Layout on Desktop (Sidebar + Month Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-[224px_minmax(0,1fr)] gap-4 items-start">
        {/* Desktop Persistent Staff Checklist */}
        <aside
          aria-label="Staff filter"
          className="hidden lg:block bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl p-4 sticky top-20 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
        >
          {renderStaffChecklist()}
        </aside>

        {/* Calendar Grid + Selected Day Breakdown */}
        <div className="space-y-4 min-w-0">
          <div
            data-testid="month-grid"
            className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
          >
            {/* Weekday Header Row */}
            <div className="grid grid-cols-7 border-b border-[#E2E7F0] dark:border-[#1F2B3A] bg-[#F8FAFC] dark:bg-[#151E2A]">
              {WEEKDAY_HEADERS.map((day, idx) => (
                <div
                  key={`${day.short}-${idx}`}
                  className={`py-2 text-center text-[11px] sm:text-xs font-medium ${
                    idx >= 5
                      ? 'text-slate-600 dark:text-slate-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span className="sm:hidden">{day.initial}</span>
                  <span className="hidden sm:inline">{day.short}</span>
                </div>
              ))}
            </div>

            {/* Day Cells */}
            <div className="grid grid-cols-7 divide-x divide-y divide-[#EAEFF5] dark:divide-[#1C2634]">
              {gridCells.map((cell, idx) => {
                const dayShifts = shiftsByDate.get(cell.dateKey) ?? [];
                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === effectiveDayKey;
                const isWeekend = idx % 7 >= 5;
                const visibleDesktop = dayShifts.slice(0, 5);
                const extraDesktop = dayShifts.length - visibleDesktop.length;
                const visibleMobile = dayShifts.slice(0, 3);
                const extraMobile = dayShifts.length - visibleMobile.length;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setActiveDayKey(cell.dateKey)}
                    aria-label={`${formatFullDate(cell.dateKey)}, ${
                      dayShifts.length
                    } ${dayShifts.length === 1 ? 'shift' : 'shifts'}`}
                    aria-pressed={isSelected}
                    className={`min-h-[68px] sm:min-h-[112px] lg:min-h-[124px] p-1 sm:p-1.5 flex flex-col items-stretch justify-start text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F5C4D] dark:focus-visible:outline-[#2DD4BF] overflow-hidden ${
                      !cell.inCurrentMonth
                        ? 'bg-[#F8FAFC] dark:bg-[#0D131B] text-slate-400 dark:text-slate-600'
                        : isSelected
                        ? 'bg-[#E6F4F0]/50 dark:bg-[#0D322C]/45 ring-1 ring-inset ring-[#0F5C4D]/35 dark:ring-[#2DD4BF]/40'
                        : isWeekend
                        ? 'bg-[#FAFBFD] dark:bg-[#0F1620] hover:bg-slate-50 dark:hover:bg-[#16202D]'
                        : 'bg-white dark:bg-[#121923] hover:bg-slate-50/80 dark:hover:bg-[#16202D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span
                        className={`text-[11px] sm:text-xs font-semibold tabular-nums inline-flex items-center justify-center rounded-md ${
                          isToday
                            ? 'bg-[#0F5C4D] dark:bg-[#0D9488] text-white px-1.5 py-0.5 leading-none'
                            : isSelected
                            ? 'text-[#0F5C4D] dark:text-[#2DD4BF]'
                            : cell.inCurrentMonth
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      >
                        {cell.dayNumber}
                      </span>
                      {dayShifts.length > 0 && (
                        <span className="hidden sm:inline text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          {dayShifts.length}
                        </span>
                      )}
                    </div>

                    {/* Mobile compact shift tags */}
                    <div className="sm:hidden flex flex-col gap-[2px] w-full">
                      {visibleMobile.map((shift) => {
                        const member = staffById.get(shift.staffId);
                        if (!member) return null;
                        return (
                          <span
                            key={shift.id}
                            className={`block w-full truncate rounded border px-1 py-[1px] text-[9px] font-medium leading-tight tabular-nums ${member.palette.bg} ${member.palette.text} ${member.palette.border}`}
                          >
                            {member.initials} {shift.startShort.replace(/am|pm/, '')}
                          </span>
                        );
                      })}
                      {extraMobile > 0 && (
                        <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 pl-0.5 leading-tight">
                          +{extraMobile}
                        </span>
                      )}
                    </div>

                    {/* Desktop & Tablet shift lines */}
                    <div className="hidden sm:flex flex-col gap-1 w-full">
                      {visibleDesktop.map((shift) => {
                        const member = staffById.get(shift.staffId);
                        if (!member) return null;
                        return (
                          <span
                            key={shift.id}
                            className={`flex items-baseline justify-between gap-1 w-full rounded border px-1 py-0.5 text-[10.5px] leading-tight tracking-[-0.02em] tabular-nums ${member.palette.bg} ${member.palette.text} ${member.palette.border}`}
                          >
                            <span className="font-semibold truncate min-w-0">
                              {member.shortName.split(' ')[0]}
                            </span>
                            <span className="opacity-90 shrink-0 whitespace-nowrap">
                              {shift.displayRange}
                            </span>
                          </span>
                        );
                      })}
                      {extraDesktop > 0 && (
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 px-1">
                          +{extraDesktop} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Agenda Details */}
          <div
            data-testid="month-day-agenda"
            className="bg-white dark:bg-[#121923] border border-[#E2E7F0] dark:border-[#1F2B3A] rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none"
          >
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#EAEFF5] dark:border-[#1C2634]">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {formatFullDate(effectiveDayKey)}
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {activeDayShifts.length}{' '}
                {activeDayShifts.length === 1 ? 'shift' : 'shifts'}
              </span>
            </div>

            {activeDayShifts.length === 0 ? (
              <p className="pt-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {monthStaff.length === 0
                  ? 'No shifts scheduled for this month.'
                  : selectedCount === 0
                  ? 'Tick one or more staff members to display their shifts.'
                  : 'No shifts scheduled for the selected staff on this date.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EAEFF5] dark:divide-[#1C2634] mt-1">
                {activeDayShifts.map((shift) => {
                  const member = staffById.get(shift.staffId);
                  if (!member) return null;
                  return (
                    <button
                      key={shift.id}
                      type="button"
                      onClick={() => onSelectShift(shift, member)}
                      className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-[#17202D] -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center text-[11px] font-bold shrink-0 ${member.palette.bg} ${member.palette.text} ${member.palette.border}`}
                          aria-hidden="true"
                        >
                          {member.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {member.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {shift.sheetTitle}
                            {shift.isCloseShift ? ' · Close' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                          {shift.displayRange}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#0F5C4D] dark:text-[#2DD4BF]">
                          {formatHours(shift.hours)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
