import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Shift, StaffMember } from '../types/shifts';
import { formatFullDate, formatHoursLong } from '../utils/shiftParser';

interface ShiftDetailModalProps {
  shift: Shift | null;
  staffMember: StaffMember | null;
  onClose: () => void;
}

export function ShiftDetailModal({
  shift,
  staffMember,
  onClose,
}: ShiftDetailModalProps) {
  useEffect(() => {
    if (!shift) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [shift, onClose]);

  if (!shift || !staffMember) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[3px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shift-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[85dvh] overflow-y-auto bg-white dark:bg-[#121923] rounded-t-3xl sm:rounded-2xl border border-[#E2E7F0] dark:border-[#243244] shadow-xl p-5 sm:p-6 pb-sheet-safe sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-bold shrink-0 ${staffMember.palette.bg} ${staffMember.palette.text} ${staffMember.palette.border}`}
              aria-hidden="true"
            >
              {staffMember.initials}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatFullDate(shift.date)}
              </p>
              <h2
                id="shift-detail-title"
                className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5 truncate"
              >
                {staffMember.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shift details"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1B2635] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-[#E6EBF2] dark:border-[#1E2A38] space-y-3.5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Shift time
            </span>
            <span className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
              {shift.displayRange}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Duration
            </span>
            <span className="font-mono text-sm font-medium tabular-nums text-[#0F5C4D] dark:text-[#2DD4BF]">
              {formatHoursLong(shift.hours)}
            </span>
          </div>

          {shift.isCloseShift && (
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Close rule applied
              </span>
              <span className="text-xs text-slate-700 dark:text-slate-300">
                {shift.dayOfWeek === 0
                  ? 'Sunday close (11pm)'
                  : 'Mon–Sat close (11:30pm)'}
              </span>
            </div>
          )}

          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Sheet entry
            </span>
            <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
              {shift.rawText}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Source page
            </span>
            <span className="text-xs text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
              {shift.sheetTitle}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
