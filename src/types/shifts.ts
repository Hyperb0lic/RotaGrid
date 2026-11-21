export interface StaffPalette {
  bg: string;
  text: string;
  border: string;
  bar: string;
  swatch: string;
}

export interface StaffMember {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  palette: StaffPalette;
}

export interface ShiftSegment {
  startMinutes: number; // Minutes from midnight (0..1440)
  endMinutes: number;   // Minutes from midnight (can exceed 1440 for post-midnight)
  durationHours: number;
  isClose: boolean;
  startLabel: string;   // e.g. "6pm"
  endLabel: string;     // e.g. "11:30pm"
}

export interface Shift {
  id: string;
  staffId: string;
  staffName: string;
  date: string;         // YYYY-MM-DD
  dayOfWeek: number;    // 0 = Sun, 1 = Mon, ..., 6 = Sat
  rawText: string;      // Original cell text, e.g. "6-CLS"
  segments: ShiftSegment[];
  displayRange: string; // e.g. "6pm-11:30pm" or "12pm-3pm / 6pm-11:30pm"
  startShort: string;   // First segment start for stacked mobile cells, e.g. "6pm"
  endShort: string;     // Last segment end for stacked mobile cells, e.g. "11:30pm"
  hours: number;
  isCloseShift: boolean;
  sheetTitle: string;
}

export interface RawSheetCell {
  formattedValue?: string;
  numberValue?: number;
  isDateFormat?: boolean;
}

export interface RawSheetGrid {
  title: string;
  rows: RawSheetCell[][];
  warning?: string;
}

export interface TabParseStat {
  title: string;
  shiftCount: number;
  warning?: string;
}

export interface ParsedSheetData {
  spreadsheetTitle: string;
  sheetTitles: string[];
  parsedSheetCount: number;
  tabStats: TabParseStat[];
  staff: StaffMember[];
  shifts: Shift[];
  minDate: string | null;
  maxDate: string | null;
}

export interface StaffHoursSummary {
  staff: StaffMember;
  totalHours: number;
  shiftCount: number;
  averageHours: number;
  closeShiftCount: number;
  shifts: Shift[];
}

export type DateOrder = 'DMY' | 'MDY';
export type ViewMode = 'week' | 'month' | 'hours';
export type HoursScope = 'week' | 'month' | 'all';
