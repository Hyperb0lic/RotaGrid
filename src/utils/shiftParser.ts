import type {
  DateOrder,
  ParsedSheetData,
  RawSheetCell,
  RawSheetGrid,
  Shift,
  ShiftSegment,
  StaffHoursSummary,
  StaffMember,
  StaffPalette,
  TabParseStat,
} from '../types/shifts';

/**
 * Curated, high-contrast, low-saturation staff palettes for both daylight and dark mode.
 * Every text/bg/border pair meets WCAG AA contrast on light and obsidian-slate dark surfaces.
 */
export const STAFF_PALETTES: StaffPalette[] = [
  {
    bg: 'bg-[#E6F4F0] dark:bg-[#0D322C]',
    text: 'text-[#0A4A3E] dark:text-[#7CE8D8]',
    border: 'border-[#B9E2D7] dark:border-[#19544A]',
    bar: 'bg-[#0F5C4D] dark:bg-[#2DD4BF]',
    swatch: '#0F766E',
  },
  {
    bg: 'bg-[#E8F0FC] dark:bg-[#132544]',
    text: 'text-[#1B428A] dark:text-[#93C0FF]',
    border: 'border-[#C3D7F7] dark:border-[#1F3D70]',
    bar: 'bg-[#2859B8] dark:bg-[#60A5FA]',
    swatch: '#3B82F6',
  },
  {
    bg: 'bg-[#FCF2E3] dark:bg-[#33220E]',
    text: 'text-[#7C460B] dark:text-[#F8C97E]',
    border: 'border-[#EED3AC] dark:border-[#593B17]',
    bar: 'bg-[#B46814] dark:bg-[#F59E0B]',
    swatch: '#D97706',
  },
  {
    bg: 'bg-[#F4EBF8] dark:bg-[#2A1838]',
    text: 'text-[#5A2876] dark:text-[#DFB3F9]',
    border: 'border-[#DEC6EA] dark:border-[#4A2963]',
    bar: 'bg-[#7A3B9E] dark:bg-[#C084FC]',
    swatch: '#9333EA',
  },
  {
    bg: 'bg-[#FCEBEA] dark:bg-[#38171A]',
    text: 'text-[#8C2B27] dark:text-[#FCA5A5]',
    border: 'border-[#F1C6C3] dark:border-[#63262C]',
    bar: 'bg-[#BE3E39] dark:bg-[#F87171]',
    swatch: '#DC2626',
  },
  {
    bg: 'bg-[#E6F4F8] dark:bg-[#0E2D38]',
    text: 'text-[#0E5163] dark:text-[#7DD3FC]',
    border: 'border-[#BBE0EA] dark:border-[#194C5F]',
    bar: 'bg-[#14748E] dark:bg-[#38BDF8]',
    swatch: '#0284C7',
  },
  {
    bg: 'bg-[#EDF5E6] dark:bg-[#1B2E14]',
    text: 'text-[#365314] dark:text-[#B5E48C]',
    border: 'border-[#CEE1B8] dark:border-[#2F5022]',
    bar: 'bg-[#4D7C0F] dark:bg-[#84CC16]',
    swatch: '#65A30D',
  },
  {
    bg: 'bg-[#EEF0FB] dark:bg-[#1A1F42]',
    text: 'text-[#313880] dark:text-[#B4BEFF]',
    border: 'border-[#CCD1F2] dark:border-[#2E3770]',
    bar: 'bg-[#4751B0] dark:bg-[#818CF8]',
    swatch: '#6366F1',
  },
];

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const WEEKDAY_NAMES: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  weds: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

/**
 * Always-excluded row labels (never staff members).
 * Explicitly excludes EVENTS as requested.
 */
const ALWAYS_EXCLUDED_PATTERNS: RegExp[] = [
  /^events?\b/i,
  /\bevents?$/i,
  /^total\b/i,
  /^totals$/i,
  /^grand\s*total/i,
  /^sub\s*total/i,
  /^hours$/i,
  /^total\s*hrs?/i,
  /^total\s*hours?/i,
  /^staff\s*count/i,
  /^headcount/i,
  /^wage/i,
  /^cost/i,
  /^budget/i,
  /^sales/i,
  /^forecast/i,
  /^notes?$/i,
  /^comments?$/i,
  /^date$/i,
  /^day$/i,
  /^days$/i,
  /^week\b/i,
  /^w\/?c\b/i,
  /^name$/i,
  /^names$/i,
  /^staff$/i,
  /^employee$/i,
  /^rota$/i,
  /^schedule$/i,
  /^holiday/i,
  /^annual\s*leave/i,
  /^sick\b/i,
  /^off$/i,
  /^unavailable/i,
  /^booked\s*off/i,
  /^key\s*holder/i,
  /^manager\s*on\s*duty/i,
  /^duty\s*manager/i,
  /^summary$/i,
  /^legend$/i,
];

/**
 * Section divider labels that are ignored if the row contains no valid shifts.
 */
const SECTION_DIVIDER_PATTERNS: RegExp[] = [
  /^bar$/i,
  /^bar\s*staff$/i,
  /^kitchen$/i,
  /^kitchen\s*staff$/i,
  /^floor$/i,
  /^floor\s*staff$/i,
  /^foh$/i,
  /^boh$/i,
  /^front\s*of\s*house$/i,
  /^back\s*of\s*house$/i,
  /^management$/i,
  /^managers$/i,
  /^supervisors?$/i,
  /^chefs?$/i,
  /^servers?$/i,
  /^waiting\s*staff$/i,
  /^security$/i,
  /^cleaners?$/i,
];

/**
 * Non-shift cell values that represent days off, leave, or blank markers.
 */
const NON_SHIFT_VALUES = new Set([
  '',
  '-',
  '--',
  '—',
  '–',
  '/',
  'x',
  'xx',
  'off',
  'day off',
  'd/o',
  'do',
  'r/o',
  'ro',
  'rdo',
  'req off',
  'requested off',
  'hol',
  'hols',
  'holiday',
  'holidays',
  'al',
  'a/l',
  'annual leave',
  'leave',
  'sick',
  'ill',
  'na',
  'n/a',
  'none',
  'nil',
  'unavail',
  'unavailable',
  'away',
  'free',
  'no',
  'tbc',
  'tba',
]);

// --- Date helpers (timezone-safe local YYYY-MM-DD arithmetic) ---

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function makeDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function isValidYMD(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function getDayOfWeek(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function addDays(dateKey: string, delta: number): string {
  const { year, month, day } = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return makeDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86400000);
}

function shiftDateKeyYear(dateKey: string, yearDelta: number): string | null {
  if (yearDelta === 0) return dateKey;
  const { year, month, day } = parseDateKey(dateKey);
  const targetYear = year + yearDelta;
  if (isValidYMD(targetYear, month, day)) {
    return makeDateKey(targetYear, month, day);
  }
  return null;
}

export function getTodayKey(now: Date = new Date()): string {
  return makeDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Returns the Monday (YYYY-MM-DD) of the week containing `dateKey`.
 */
export function getWeekStart(dateKey: string): string {
  const dow = getDayOfWeek(dateKey); // 0=Sun, 1=Mon...6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  return addDays(dateKey, offsetToMonday);
}

/**
 * Returns the 7 date keys (Mon..Sun) for the week starting at `weekStartKey`.
 */
export function getWeekDays(weekStartKey: string): string[] {
  const monday = getWeekStart(weekStartKey);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export interface MonthCalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  dayOfWeek: number;
}

/**
 * Returns a Mon-Sun grid (35 or 42 cells) covering the given year and 1-indexed month.
 */
export function getMonthGridDays(year: number, month: number): MonthCalendarCell[] {
  const firstOfMonth = makeDateKey(year, month, 1);
  const startKey = getWeekStart(firstOfMonth);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastOfMonth = makeDateKey(year, month, daysInMonth);
  const lastDow = getDayOfWeek(lastOfMonth);
  const trailingDays = lastDow === 0 ? 0 : 7 - lastDow;
  const endKey = addDays(lastOfMonth, trailingDays);

  const cells: MonthCalendarCell[] = [];
  let cursor = startKey;
  while (cursor <= endKey && cells.length < 42) {
    const parsed = parseDateKey(cursor);
    cells.push({
      dateKey: cursor,
      dayNumber: parsed.day,
      inCurrentMonth: parsed.year === year && parsed.month === month,
      dayOfWeek: getDayOfWeek(cursor),
    });
    cursor = addDays(cursor, 1);
  }
  return cells;
}

/**
 * Converts a Google Sheets / Excel serial date number (days since 1899-12-30) to YYYY-MM-DD.
 */
export function serialDateToDateKey(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 36526 || serial > 73050) {
    return null;
  }
  const wholeDays = Math.floor(serial);
  const dt = new Date(Date.UTC(1899, 11, 30 + wholeDays));
  return makeDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function normalizeYear(rawYear: number): number {
  if (rawYear < 100) {
    return 2000 + rawYear;
  }
  return rawYear;
}

function resolveDayMonthPair(
  a: number,
  b: number,
  dateOrder: DateOrder
): { day: number; month: number } {
  if (a > 12 && b <= 12) return { day: a, month: b };
  if (b > 12 && a <= 12) return { day: b, month: a };
  return dateOrder === 'MDY' ? { day: b, month: a } : { day: a, month: b };
}

/**
 * Extracts a hint { year, month?, anchorDate? } from a sheet tab title or banner text.
 */
export function extractDateHint(
  text: string,
  fallbackYear: number = new Date().getFullYear(),
  dateOrder: DateOrder = 'DMY'
): { year: number; month?: number; anchorDate?: string } {
  const cleaned = text.trim();
  if (!cleaned) return { year: fallbackYear };

  // Google gviz Date(Y,M,D) where M is 0-indexed
  const gviz = cleaned.match(/Date\(\s*(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})/);
  if (gviz) {
    const y = Number(gviz[1]);
    const m = Number(gviz[2]) + 1;
    const d = Number(gviz[3]);
    if (isValidYMD(y, m, d)) {
      return { year: y, month: m, anchorDate: makeDateKey(y, m, d) };
    }
  }

  // Full ISO date
  const isoMatch = cleaned.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidYMD(y, m, d)) {
      return { year: y, month: m, anchorDate: makeDateKey(y, m, d) };
    }
  }

  // DD/MM/YYYY or DD/MM/YY
  const dmyFull = cleaned.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/);
  if (dmyFull) {
    const { day, month } = resolveDayMonthPair(
      Number(dmyFull[1]),
      Number(dmyFull[2]),
      dateOrder
    );
    const y = normalizeYear(Number(dmyFull[3]));
    if (isValidYMD(y, month, day)) {
      return { year: y, month, anchorDate: makeDateKey(y, month, day) };
    }
  }

  // Day + Month name (+ optional year)
  const dayMonthRe =
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b(?:\s*,?\s*(\d{2,4}))?/i;
  const dmMatch = cleaned.match(dayMonthRe);
  if (dmMatch) {
    const day = Number(dmMatch[1]);
    const month = MONTH_MAP[dmMatch[2].toLowerCase()];
    const year = dmMatch[3] ? normalizeYear(Number(dmMatch[3])) : fallbackYear;
    if (month && isValidYMD(year, month, day)) {
      return { year, month, anchorDate: makeDateKey(year, month, day) };
    }
  }

  // Month name + Day (+ optional year)
  const monthDayRe =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:\s*,?\s*(\d{2,4}))?/i;
  const mdMatch = cleaned.match(monthDayRe);
  if (mdMatch) {
    const month = MONTH_MAP[mdMatch[1].toLowerCase()];
    const day = Number(mdMatch[2]);
    const year = mdMatch[3] ? normalizeYear(Number(mdMatch[3])) : fallbackYear;
    const onlyMonthYear = new RegExp(
      `^${mdMatch[1]}\\s+${mdMatch[2]}$`,
      'i'
    ).test(cleaned);
    if (onlyMonthYear && day >= 24 && day <= 35 && !mdMatch[3]) {
      return { year: 2000 + day, month };
    }
    if (month && isValidYMD(year, month, day)) {
      return { year, month, anchorDate: makeDateKey(year, month, day) };
    }
  }

  // DD/MM without year
  const dmShort = cleaned.match(/\b(\d{1,2})[\/.](\d{1,2})\b/);
  if (dmShort) {
    const { day, month } = resolveDayMonthPair(
      Number(dmShort[1]),
      Number(dmShort[2]),
      dateOrder
    );
    if (isValidYMD(fallbackYear, month, day)) {
      return { year: fallbackYear, month, anchorDate: makeDateKey(fallbackYear, month, day) };
    }
  }

  // Month name + optional year
  const monthOnly = cleaned.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b(?:\s*['’]?(\d{2,4}))?/i
  );
  if (monthOnly) {
    const month = MONTH_MAP[monthOnly[1].toLowerCase()];
    const year = monthOnly[2] ? normalizeYear(Number(monthOnly[2])) : fallbackYear;
    return { year, month };
  }

  const yearOnly = cleaned.match(/\b(20\d{2})\b/);
  if (yearOnly) {
    return { year: Number(yearOnly[1]) };
  }

  return { year: fallbackYear };
}

/**
 * Parses a single spreadsheet cell into a YYYY-MM-DD date key if it represents a calendar date.
 * Handles Google Sheets / Excel serial numbers, gviz Date(Y,M,D), ISO, UK/US, and named months.
 */
export function parseDateCell(
  cell: RawSheetCell | undefined,
  hint: { year: number; month?: number },
  dateOrder: DateOrder = 'DMY'
): string | null {
  if (!cell) return null;

  // 1. Exact Google Sheets / Excel Date serial number
  if (cell.isDateFormat && typeof cell.numberValue === 'number') {
    const serialKey = serialDateToDateKey(cell.numberValue);
    if (serialKey) return serialKey;
  }

  const raw = (cell.formattedValue ?? '').trim();
  if (!raw) return null;

  // 2. Google Visualization (gviz/tq) Date(YYYY, M, D) where M is 0-indexed
  const gviz = raw.match(/^Date\(\s*(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})/);
  if (gviz) {
    const y = Number(gviz[1]);
    const m = Number(gviz[2]) + 1;
    const d = Number(gviz[3]);
    return isValidYMD(y, m, d) ? makeDateKey(y, m, d) : null;
  }

  // Don't treat obvious shift strings (containing am/pm or CLS or colons) as dates
  if (/\b(cls|close|cl|am|pm)\b/i.test(raw) || /\d:\d{2}/.test(raw)) {
    return null;
  }

  // Strip leading or trailing weekday names like "Mon ", "Monday, ", "Tue - ", "02/01 Sat"
  const withoutWeekday = raw
    .replace(
      /^(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\s*[,.\-\/]?\s*/i,
      ''
    )
    .replace(
      /\s*[,.\-\/(]*\s*(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\)?$/i,
      ''
    )
    .trim();

  if (!withoutWeekday) return null;

  // ISO YYYY-MM-DD
  const iso = withoutWeekday.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    return isValidYMD(y, m, d) ? makeDateKey(y, m, d) : null;
  }

  // DD/MM/YYYY, DD/MM/YY, DD-MM-YYYY, DD.MM.YY
  const dmy = withoutWeekday.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (dmy) {
    const { day, month } = resolveDayMonthPair(
      Number(dmy[1]),
      Number(dmy[2]),
      dateOrder
    );
    const y = normalizeYear(Number(dmy[3]));
    return isValidYMD(y, month, day) ? makeDateKey(y, month, day) : null;
  }

  // DD/MM or DD.MM (must use / or . so shift ranges like "12-6" are never misread as dates)
  const dmSlash = withoutWeekday.match(/^(\d{1,2})[\/.](\d{1,2})$/);
  if (dmSlash) {
    const { day, month } = resolveDayMonthPair(
      Number(dmSlash[1]),
      Number(dmSlash[2]),
      dateOrder
    );
    return isValidYMD(hint.year, month, day)
      ? makeDateKey(hint.year, month, day)
      : null;
  }

  // "16 Nov", "16th November 2026", "16-Nov", "16-Nov-26"
  const dayMonth = withoutWeekday.match(
    /^(\d{1,2})(?:st|nd|rd|th)?[\s.\-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:[\s,.\-]+(\d{2,4}))?$/i
  );
  if (dayMonth) {
    const day = Number(dayMonth[1]);
    const month = MONTH_MAP[dayMonth[2].toLowerCase()];
    const year = dayMonth[3] ? normalizeYear(Number(dayMonth[3])) : hint.year;
    return month && isValidYMD(year, month, day)
      ? makeDateKey(year, month, day)
      : null;
  }

  // "Nov 16", "November 16th, 2026"
  const monthDay = withoutWeekday.match(
    /^(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s.\-]+(\d{1,2})(?:st|nd|rd|th)?(?:[\s,.\-]+(\d{2,4}))?$/i
  );
  if (monthDay) {
    const month = MONTH_MAP[monthDay[1].toLowerCase()];
    const day = Number(monthDay[2]);
    const year = monthDay[3] ? normalizeYear(Number(monthDay[3])) : hint.year;
    return month && isValidYMD(year, month, day)
      ? makeDateKey(year, month, day)
      : null;
  }

  // Ordinal day or weekday + bare day number when month is known from tab title: "Mon 16", "16th"
  if (hint.month) {
    const hadWeekday = withoutWeekday !== raw;
    const ordinalMatch = withoutWeekday.match(/^(\d{1,2})(st|nd|rd|th)$/i);
    if (ordinalMatch) {
      const day = Number(ordinalMatch[1]);
      return isValidYMD(hint.year, hint.month, day)
        ? makeDateKey(hint.year, hint.month, day)
        : null;
    }
    if (hadWeekday && /^\d{1,2}$/.test(withoutWeekday)) {
      const day = Number(withoutWeekday);
      return isValidYMD(hint.year, hint.month, day)
        ? makeDateKey(hint.year, hint.month, day)
        : null;
    }
  }

  return null;
}

function parseWeekdayLabel(text: string): number | null {
  const cleaned = text.trim().toLowerCase().replace(/\.$/, '');
  return cleaned in WEEKDAY_NAMES ? WEEKDAY_NAMES[cleaned] : null;
}

// --- Shift time parsing & CLS rules ---

interface ParsedTimeToken {
  hour: number;
  minute: number;
  hasMeridiem: boolean;
  meridiem?: 'am' | 'pm';
  is24Hour: boolean;
  isClose: boolean;
}

/**
 * Returns close time in minutes from midnight:
 * - Mon–Sat (dayOfWeek 1..6): 11:30pm = 1410
 * - Sun (dayOfWeek 0): 11:00pm = 1380
 */
export function getCloseTimeMinutes(dayOfWeek: number): number {
  return dayOfWeek === 0 ? 23 * 60 : 23 * 60 + 30;
}

/**
 * Formats minutes from midnight into clean compact 12-hour strings like:
 * 1080 -> "6pm", 1410 -> "11:30pm", 720 -> "12pm", 1440 -> "12am"
 */
export function formatMinutesToTimeLabel(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return mins === 0 ? `${h12}${period}` : `${h12}:${pad2(mins)}${period}`;
}

function parseTimeToken(raw: string): ParsedTimeToken | null {
  const token = raw.trim().toLowerCase();
  if (!token) return null;

  if (/^(cls|cl|close|closing|c)$/.test(token)) {
    return {
      hour: 23,
      minute: 30,
      hasMeridiem: true,
      meridiem: 'pm',
      is24Hour: true,
      isClose: true,
    };
  }

  const m = token.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a|p)?$/);
  if (m) {
    const rawHour = Number(m[1]);
    const minute = m[2] !== undefined ? Number(m[2]) : 0;
    const merRaw = m[3];
    if (minute < 0 || minute > 59 || rawHour < 0 || rawHour > 24) return null;

    let meridiem: 'am' | 'pm' | undefined;
    if (merRaw === 'am' || merRaw === 'a') meridiem = 'am';
    if (merRaw === 'pm' || merRaw === 'p') meridiem = 'pm';

    const hasMeridiem = meridiem !== undefined;
    const is24Hour = !hasMeridiem && (rawHour === 0 || rawHour >= 13);

    return {
      hour: rawHour,
      minute,
      hasMeridiem,
      meridiem,
      is24Hour,
      isClose: false,
    };
  }

  const mil = token.match(/^([01]\d|2[0-3])([0-5]\d)$/);
  if (mil) {
    return {
      hour: Number(mil[1]),
      minute: Number(mil[2]),
      hasMeridiem: false,
      is24Hour: true,
      isClose: false,
    };
  }

  return null;
}

function resolveExplicitMinutes(tok: ParsedTimeToken): number {
  let h = tok.hour;
  if (tok.hasMeridiem && tok.meridiem) {
    if (tok.meridiem === 'am') {
      h = h === 12 ? 0 : h;
    } else {
      h = h === 12 ? 12 : h < 12 ? h + 12 : h;
    }
  }
  return h * 60 + tok.minute;
}

/**
 * Parses a single shift segment (e.g. "6-CLS", "Bar 5:30-CLS", "18:00-23:30", "12-6 (MOD)")
 * given the dayOfWeek (0 = Sun, 1..6 = Mon..Sat) so CLS resolves accurately.
 */
export function parseShiftSegment(rawSegment: string, dayOfWeek: number): ShiftSegment | null {
  const cleaned = rawSegment
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  // Reject calendar date strings like "16-11-2026" or "2026-11-16"
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(cleaned) || /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(cleaned)) {
    return null;
  }

  // Unanchored range match so role tags like "Bar 6-CLS" or "6-CLS *" still parse cleanly
  const rangeMatch = cleaned.match(
    /(?:^|[^\d:/])(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|a|p)?|\d{4})\s*(?:[-–—]|\b(?:to|til|till|until)\b)\s*(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|a|p)?|\d{4}|cls|close|closing|cl|c)(?=$|[^\w:.])/i
  );
  if (!rangeMatch) return null;

  const startTok = parseTimeToken(rangeMatch[1]);
  const endTok = parseTimeToken(rangeMatch[2]);
  if (!startTok || !endTok || startTok.isClose) return null;

  let startMinutes: number;
  let endMinutes: number;

  if (endTok.isClose) {
    endMinutes = getCloseTimeMinutes(dayOfWeek);
    if (startTok.hasMeridiem || startTok.is24Hour) {
      startMinutes = resolveExplicitMinutes(startTok);
    } else if (startTok.hour === 12) {
      startMinutes = 12 * 60 + startTok.minute;
    } else if (startTok.hour >= 1 && startTok.hour <= 8) {
      startMinutes = (startTok.hour + 12) * 60 + startTok.minute;
    } else {
      startMinutes = startTok.hour * 60 + startTok.minute;
    }
  } else {
    if (startTok.hasMeridiem || startTok.is24Hour) {
      startMinutes = resolveExplicitMinutes(startTok);
    } else if (startTok.hour === 12) {
      startMinutes = 12 * 60 + startTok.minute;
    } else if (startTok.hour >= 8 && startTok.hour <= 11) {
      startMinutes = startTok.hour * 60 + startTok.minute;
    } else {
      startMinutes = (startTok.hour + 12) * 60 + startTok.minute;
    }

    if (endTok.hasMeridiem || endTok.is24Hour) {
      endMinutes = resolveExplicitMinutes(endTok);
      if (endMinutes <= startMinutes) {
        endMinutes += 24 * 60;
      }
    } else if (endTok.hour === 12) {
      endMinutes = startMinutes < 12 * 60 ? 12 * 60 + endTok.minute : 24 * 60 + endTok.minute;
    } else {
      const amCandidate = endTok.hour * 60 + endTok.minute;
      const pmCandidate = (endTok.hour + 12) * 60 + endTok.minute;
      const nextDayAm = (endTok.hour + 24) * 60 + endTok.minute;

      if (startMinutes < 12 * 60) {
        if (endTok.hour >= 9 && endTok.hour <= 11 && amCandidate > startMinutes && endTok.hour - startTok.hour >= 2) {
          endMinutes = amCandidate;
        } else if (pmCandidate > startMinutes) {
          endMinutes = pmCandidate;
        } else {
          endMinutes = nextDayAm;
        }
      } else {
        if (pmCandidate > startMinutes) {
          endMinutes = pmCandidate;
        } else {
          endMinutes = nextDayAm;
        }
      }
    }
  }

  const durationMinutes = endMinutes - startMinutes;
  if (durationMinutes <= 0 || durationMinutes > 20 * 60) {
    return null;
  }

  const durationHours = Math.round((durationMinutes / 60) * 100) / 100;

  return {
    startMinutes,
    endMinutes,
    durationHours,
    isClose: endTok.isClose,
    startLabel: formatMinutesToTimeLabel(startMinutes),
    endLabel: formatMinutesToTimeLabel(endMinutes),
  };
}

/**
 * Parses a spreadsheet cell value into a Shift (supports single or split shifts).
 * Returns null for empty, OFF, HOL, or non-shift cells.
 */
export function parseShiftCell(
  rawText: string,
  dateKey: string,
  staffId: string,
  staffName: string,
  sheetTitle: string
): Shift | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (NON_SHIFT_VALUES.has(lower)) return null;

  if (/^[£$€]?\d+(?:\.\d+)?\s*(?:h|hrs|hours)?$/i.test(trimmed)) {
    return null;
  }

  const dayOfWeek = getDayOfWeek(dateKey);

  const parts = trimmed
    .split(/[\n\/&+,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const segments: ShiftSegment[] = [];
  for (const part of parts) {
    const seg = parseShiftSegment(part, dayOfWeek);
    if (seg) {
      segments.push(seg);
    }
  }

  if (segments.length === 0) return null;

  const totalHours =
    Math.round(segments.reduce((acc, s) => acc + s.durationHours, 0) * 100) / 100;
  const displayRange = segments
    .map((s) => `${s.startLabel}-${s.endLabel}`)
    .join(' / ');

  return {
    id: `${dateKey}__${staffId}`,
    staffId,
    staffName,
    date: dateKey,
    dayOfWeek,
    rawText: trimmed,
    segments,
    displayRange,
    startShort: segments[0].startLabel,
    endShort: segments[segments.length - 1].endLabel,
    hours: totalHours,
    isCloseShift: segments.some((s) => s.isClose),
    sheetTitle,
  };
}

// --- Row / Name Normalization & Filtering ---

export function isAlwaysExcludedRowName(name: string): boolean {
  const cleaned = name.trim();
  if (!cleaned) return true;
  if (/^[\d\s.,:%£$€\-–—\/]+$/.test(cleaned)) return true;
  return ALWAYS_EXCLUDED_PATTERNS.some((re) => re.test(cleaned));
}

export function isSectionDividerName(name: string): boolean {
  const cleaned = name.trim();
  return SECTION_DIVIDER_PATTERNS.some((re) => re.test(cleaned));
}

export function normalizeStaffName(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (collapsed === collapsed.toUpperCase() && /[A-Z]/.test(collapsed)) {
    return collapsed
      .toLowerCase()
      .replace(/(^|[\s\-'])[a-z]/g, (ch) => ch.toUpperCase());
  }
  return collapsed;
}

export function makeStaffId(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getShortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// --- Multi-Tab Spreadsheet Grid Parser ---

interface DetectedHeaderBlock {
  headerRowIndex: number;
  dataStartRowIndex: number;
  nameColIndex: number;
  dateCols: Map<number, string>;
  hasWeekdayAlignment?: boolean;
}

function extractInlineWeekday(text: string): number | null {
  const m = text
    .trim()
    .match(
      /^(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/i
    );
  if (!m) return null;
  return parseWeekdayLabel(m[1]);
}

function shiftDateMapYears(
  dateCols: Map<number, string>,
  yearDelta: number
): Map<number, string> {
  if (yearDelta === 0) return dateCols;
  const shifted = new Map<number, string>();
  for (const [col, dk] of dateCols.entries()) {
    const next = shiftDateKeyYear(dk, yearDelta);
    shifted.set(col, next ?? dk);
  }
  return shifted;
}

function getDateMapBounds(dateCols: Map<number, string>): { min: string; max: string } | null {
  if (dateCols.size === 0) return null;
  let min = '';
  let max = '';
  for (const dk of dateCols.values()) {
    if (!min || dk < min) min = dk;
    if (!max || dk > max) max = dk;
  }
  return { min, max };
}

function resolveDateRowForOrder(
  row: RawSheetCell[],
  hint: { year: number; month?: number; anchorDate?: string },
  dateOrder: DateOrder
): Map<number, string> {
  const found = new Map<number, string>();
  let runningHint = { ...hint };
  let lastDate: string | null = null;

  for (let c = 0; c < row.length; c++) {
    let dk = parseDateCell(row[c], runningHint, dateOrder);
    if (dk) {
      if (lastDate && dk <= lastDate) {
        const lastParsed = parseDateKey(lastDate);
        const curParsed = parseDateKey(dk);
        let adjusted: string | null = null;

        // 1. Year-behind rollover across Dec->Jan (and remaining Jan columns in the same row
        //    when Google Sheets stamped year 2026 on 1/1, 2/1, 3/1 typed during 2026).
        for (const candidateYear of [lastParsed.year, lastParsed.year + 1]) {
          if (isValidYMD(candidateYear, curParsed.month, curParsed.day)) {
            const candidate = makeDateKey(
              candidateYear,
              curParsed.month,
              curParsed.day
            );
            const delta = diffDays(lastDate, candidate);
            if (delta >= 1 && delta <= 31) {
              adjusted = candidate;
              break;
            }
          }
        }

        // 2. Month-behind rollover for bare day / ordinal cells crossing month end (e.g. 31 -> 1)
        if (
          !adjusted &&
          curParsed.month === lastParsed.month &&
          curParsed.day < lastParsed.day
        ) {
          const nextMonth = curParsed.month === 12 ? 1 : curParsed.month + 1;
          const nextYear =
            curParsed.month === 12 ? lastParsed.year + 1 : lastParsed.year;
          if (isValidYMD(nextYear, nextMonth, curParsed.day)) {
            const candidate = makeDateKey(nextYear, nextMonth, curParsed.day);
            const delta = diffDays(lastDate, candidate);
            if (delta >= 1 && delta <= 31) {
              adjusted = candidate;
            }
          }
        }

        if (adjusted) {
          dk = adjusted;
        }
      }

      found.set(c, dk);
      lastDate = dk;
      const parsed = parseDateKey(dk);
      runningHint = { year: parsed.year, month: parsed.month };
    }
  }

  if (found.size >= 2) {
    const sortedCols = Array.from(found.keys()).sort((a, b) => a - b);
    const firstCol = sortedCols[0];
    for (let c = Math.max(0, firstCol - 6); c < row.length; c++) {
      if (found.has(c)) continue;
      const raw = (row[c]?.formattedValue ?? '').trim();
      if (/^\d{1,2}$/.test(raw)) {
        // Use nearest already-resolved column as anchor so month/year rollovers stay exact
        let nearestCol = firstCol;
        let nearestDist = Math.abs(c - firstCol);
        for (const existingCol of sortedCols) {
          const dist = Math.abs(c - existingCol);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestCol = existingCol;
          }
        }
        const anchorDate = found.get(nearestCol)!;
        const expected = addDays(anchorDate, c - nearestCol);
        if (parseDateKey(expected).day === Number(raw)) {
          found.set(c, expected);
        }
      }
    }
  }

  return found;
}

function scoreDateRowContinuity(
  dateCols: Map<number, string>,
  preferredBonus: number
): number {
  const sortedCols = Array.from(dateCols.keys()).sort((a, b) => a - b);
  if (sortedCols.length < 2) return preferredBonus;

  let score = preferredBonus;
  for (let i = 1; i < sortedCols.length; i++) {
    const colGap = sortedCols[i] - sortedCols[i - 1];
    const dayGap = diffDays(
      dateCols.get(sortedCols[i - 1])!,
      dateCols.get(sortedCols[i])!
    );
    if (dayGap === colGap) {
      score += 10;
    } else if (dayGap >= 1 && dayGap <= 7) {
      score += 3;
    } else if (dayGap <= 0 || dayGap > 25) {
      score -= 6;
    }
  }
  return score;
}

function resolveDateRow(
  row: RawSheetCell[],
  hint: { year: number; month?: number; anchorDate?: string },
  dateOrder: DateOrder
): Map<number, string> {
  const primary = resolveDateRowForOrder(row, hint, dateOrder);
  const altOrder: DateOrder = dateOrder === 'DMY' ? 'MDY' : 'DMY';
  const alt = resolveDateRowForOrder(row, hint, altOrder);

  if (
    alt.size >= 2 &&
    scoreDateRowContinuity(alt, 0) > scoreDateRowContinuity(primary, 1)
  ) {
    return alt;
  }
  return primary;
}

/**
 * Verifies a block's date columns against explicit weekday labels (separate weekday header row
 * above/below, or non-serial inline weekday prefixes like "Mon 04/01"). If shifting the year by
 * +1 or -1 aligns the weekdays (e.g., Google Sheets stamped 2026 on Jan 2027 dates typed in 2026),
 * returns the aligned date map.
 */
function alignDateColsToWeekdays(
  dateCols: Map<number, string>,
  dateRow: RawSheetCell[],
  aboveRow?: RawSheetCell[],
  belowRow?: RawSheetCell[]
): { dateCols: Map<number, string>; aligned: boolean } {
  const expectations: Array<{ col: number; dow: number }> = [];

  for (const col of dateCols.keys()) {
    let dow: number | null = null;
    if (aboveRow) {
      dow = parseWeekdayLabel(aboveRow[col]?.formattedValue ?? '');
    }
    if (dow === null && belowRow) {
      dow = parseWeekdayLabel(belowRow[col]?.formattedValue ?? '');
    }
    // Only trust inline weekday text if it wasn't auto-formatted from an Excel date serial
    if (dow === null && !dateRow[col]?.isDateFormat) {
      dow = extractInlineWeekday(dateRow[col]?.formattedValue ?? '');
    }
    if (dow !== null) {
      expectations.push({ col, dow });
    }
  }

  if (expectations.length < 3) {
    return { dateCols, aligned: false };
  }

  const countMatches = (map: Map<number, string>) => {
    let hits = 0;
    for (const { col, dow } of expectations) {
      const dk = map.get(col);
      if (dk && getDayOfWeek(dk) === dow) hits++;
    }
    return hits;
  };

  const threshold = Math.ceil(expectations.length * 0.8);
  const baseHits = countMatches(dateCols);
  if (baseHits >= threshold) {
    return { dateCols, aligned: true };
  }

  const plusOne = shiftDateMapYears(dateCols, 1);
  const minusOne = shiftDateMapYears(dateCols, -1);
  const plusHits = countMatches(plusOne);
  const minusHits = countMatches(minusOne);

  if (plusHits >= threshold && plusHits >= minusHits && plusHits > baseHits) {
    return { dateCols: plusOne, aligned: true };
  }
  if (minusHits >= threshold && minusHits > plusHits && minusHits > baseHits) {
    return { dateCols: minusOne, aligned: true };
  }

  return { dateCols, aligned: false };
}

function tryWeekdayHeaderRow(
  rows: RawSheetCell[][],
  r: number,
  hint: { year: number; month?: number; anchorDate?: string },
  dateOrder: DateOrder
): DetectedHeaderBlock | null {
  const row = rows[r];
  if (!row) return null;

  const weekdayCols: Array<{ col: number; dow: number }> = [];
  for (let c = 0; c < row.length; c++) {
    const val = (row[c]?.formattedValue ?? '').trim();
    const dow = parseWeekdayLabel(val);
    if (dow !== null) {
      weekdayCols.push({ col: c, dow });
    }
  }

  if (weekdayCols.length < 4) return null;

  const firstWeekdayCol = weekdayCols[0].col;
  const nameColIndex = Math.max(0, firstWeekdayCol - 1);

  const nextRow = rows[r + 1];
  if (nextRow) {
    const nextDates = resolveDateRow(nextRow, hint, dateOrder);
    if (nextDates.size >= 3) {
      const aligned = alignDateColsToWeekdays(nextDates, nextRow, row);
      return {
        headerRowIndex: r + 1,
        dataStartRowIndex: r + 2,
        nameColIndex,
        dateCols: aligned.dateCols,
        hasWeekdayAlignment: aligned.aligned,
      };
    }

    if (hint.month) {
      const bareDates = new Map<number, string>();
      let curMonth = hint.month;
      let curYear = hint.year;
      let prevDay = -1;
      for (const { col } of weekdayCols) {
        const raw = (nextRow[col]?.formattedValue ?? '').trim();
        if (/^\d{1,2}$/.test(raw)) {
          const day = Number(raw);
          if (prevDay !== -1 && day < prevDay) {
            curMonth += 1;
            if (curMonth > 12) {
              curMonth = 1;
              curYear += 1;
            }
          }
          if (isValidYMD(curYear, curMonth, day)) {
            bareDates.set(col, makeDateKey(curYear, curMonth, day));
            prevDay = day;
          }
        }
      }
      if (bareDates.size >= 3) {
        const aligned = alignDateColsToWeekdays(bareDates, nextRow, row);
        return {
          headerRowIndex: r + 1,
          dataStartRowIndex: r + 2,
          nameColIndex,
          dateCols: aligned.dateCols,
          hasWeekdayAlignment: aligned.aligned,
        };
      }
    }
  }

  if (hint.anchorDate) {
    const dateCols = new Map<number, string>();
    const anchorDow = getDayOfWeek(hint.anchorDate);
    const firstDow = weekdayCols[0].dow;
    let baseDate = hint.anchorDate;
    if (anchorDow !== firstDow) {
      const diff = (firstDow - anchorDow + 7) % 7;
      baseDate = addDays(hint.anchorDate, diff);
    }
    for (let i = 0; i < weekdayCols.length; i++) {
      dateCols.set(weekdayCols[i].col, addDays(baseDate, i));
    }
    return {
      headerRowIndex: r,
      dataStartRowIndex: r + 1,
      nameColIndex,
      dateCols,
      hasWeekdayAlignment: true,
    };
  }

  return null;
}

function detectHeaderBlocks(
  sheet: RawSheetGrid,
  fallbackYear: number,
  dateOrder: DateOrder
): DetectedHeaderBlock[] {
  const blocks: DetectedHeaderBlock[] = [];
  let runningHint = extractDateHint(sheet.title, fallbackYear, dateOrder);
  let lastBlockMaxDate: string | null = null;
  let r = 0;

  const pushBlockWithContinuity = (block: DetectedHeaderBlock) => {
    const bounds = getDateMapBounds(block.dateCols);
    if (bounds && lastBlockMaxDate && bounds.min <= lastBlockMaxDate && !block.hasWeekdayAlignment) {
      const shiftedMin = shiftDateKeyYear(bounds.min, 1);
      if (shiftedMin) {
        const gap = diffDays(lastBlockMaxDate, shiftedMin);
        if (gap >= -3 && gap <= 65) {
          block.dateCols = shiftDateMapYears(block.dateCols, 1);
        }
      }
    }
    blocks.push(block);
    const finalBounds = getDateMapBounds(block.dateCols);
    if (finalBounds) {
      lastBlockMaxDate = finalBounds.max;
      const last = parseDateKey(finalBounds.max);
      runningHint = { year: last.year, month: last.month };
    }
  };

  while (r < sheet.rows.length) {
    const row = sheet.rows[r] ?? [];

    const nonEmptyCells = row
      .map((c) => (c?.formattedValue ?? '').trim())
      .filter(Boolean);
    if (nonEmptyCells.length >= 1 && nonEmptyCells.length <= 3) {
      const bannerHint = extractDateHint(
        nonEmptyCells.join(' '),
        runningHint.year,
        dateOrder
      );
      if (bannerHint.anchorDate || bannerHint.month) {
        runningHint = {
          year: bannerHint.year,
          month: bannerHint.month ?? runningHint.month,
          anchorDate: bannerHint.anchorDate ?? runningHint.anchorDate,
        };
      }
    }

    const dateCols = resolveDateRow(row, runningHint, dateOrder);
    if (dateCols.size >= 2) {
      const minDateCol = Math.min(...dateCols.keys());
      const nameColIndex = Math.max(0, minDateCol - 1);

      let dataStartRowIndex = r + 1;
      const prevRow = r > 0 ? sheet.rows[r - 1] : undefined;
      const nextRow = sheet.rows[r + 1];
      let belowWeekdayRow: RawSheetCell[] | undefined;
      if (nextRow) {
        let weekdayHits = 0;
        for (const col of dateCols.keys()) {
          const val = (nextRow[col]?.formattedValue ?? '').trim();
          if (parseWeekdayLabel(val) !== null) weekdayHits++;
        }
        if (weekdayHits >= 2) {
          dataStartRowIndex = r + 2;
          belowWeekdayRow = nextRow;
        }
      }

      const aligned = alignDateColsToWeekdays(
        dateCols,
        row,
        prevRow,
        belowWeekdayRow
      );

      pushBlockWithContinuity({
        headerRowIndex: r,
        dataStartRowIndex,
        nameColIndex,
        dateCols: aligned.dateCols,
        hasWeekdayAlignment: aligned.aligned,
      });

      r = dataStartRowIndex;
      continue;
    }

    const weekdayBlock = tryWeekdayHeaderRow(sheet.rows, r, runningHint, dateOrder);
    if (weekdayBlock) {
      pushBlockWithContinuity(weekdayBlock);
      r = weekdayBlock.dataStartRowIndex;
      continue;
    }

    r++;
  }

  return blocks;
}

/**
 * Fallback parser for transposed sheets (dates down Column 0/1, staff names across top row)
 * or flat 3-column tables (Date | Name | Shift).
 */
function parseFallbackSheetLayouts(
  sheet: RawSheetGrid,
  fallbackYear: number,
  dateOrder: DateOrder
): Array<{ rawName: string; dateKey: string; cellText: string }> {
  const hint = extractDateHint(sheet.title, fallbackYear, dateOrder);
  const results: Array<{ rawName: string; dateKey: string; cellText: string }> = [];

  const rollSequentialDate = (dk: string, lastDate: string | null): string => {
    if (!lastDate || dk > lastDate) return dk;
    const lastParsed = parseDateKey(lastDate);
    const curParsed = parseDateKey(dk);
    for (const candidateYear of [lastParsed.year, lastParsed.year + 1]) {
      if (isValidYMD(candidateYear, curParsed.month, curParsed.day)) {
        const candidate = makeDateKey(candidateYear, curParsed.month, curParsed.day);
        const delta = diffDays(lastDate, candidate);
        if (delta >= 1 && delta <= 31) return candidate;
      }
    }
    return dk;
  };

  // 1. Transposed layout: Dates down col 0 or 1, names across header row above
  for (let dateCol = 0; dateCol <= 1; dateCol++) {
    const dateRows: Array<{ r: number; dateKey: string }> = [];
    let runningHint = { ...hint };
    let lastDate: string | null = null;
    for (let r = 0; r < sheet.rows.length; r++) {
      let dk = parseDateCell(sheet.rows[r]?.[dateCol], runningHint, dateOrder);
      if (dk) {
        dk = rollSequentialDate(dk, lastDate);
        dateRows.push({ r, dateKey: dk });
        lastDate = dk;
        const p = parseDateKey(dk);
        runningHint = { year: p.year, month: p.month };
      }
    }
    if (dateRows.length >= 2) {
      const headerRowIdx = Math.max(0, dateRows[0].r - 1);
      const headerRow = sheet.rows[headerRowIdx] ?? [];
      const staffCols: Array<{ col: number; rawName: string }> = [];
      for (let c = dateCol + 1; c < headerRow.length; c++) {
        const rawName = (headerRow[c]?.formattedValue ?? '').trim();
        if (rawName && !isAlwaysExcludedRowName(rawName)) {
          staffCols.push({ col: c, rawName });
        }
      }
      if (staffCols.length > 0) {
        for (const dr of dateRows) {
          const row = sheet.rows[dr.r] ?? [];
          for (const sc of staffCols) {
            const cellText = (row[sc.col]?.formattedValue ?? '').trim();
            if (cellText) {
              results.push({ rawName: sc.rawName, dateKey: dr.dateKey, cellText });
            }
          }
        }
        return results;
      }
    }
  }

  // 2. Flat table layout: Date | Name | Shift
  for (let r = 0; r < Math.min(5, sheet.rows.length); r++) {
    const hdr = (sheet.rows[r] ?? []).map((c) =>
      (c?.formattedValue ?? '').trim().toLowerCase()
    );
    const dCol = hdr.findIndex((h) => /\bdate\b/.test(h));
    const nCol = hdr.findIndex((h) => /\b(name|staff|employee|person)\b/.test(h));
    const sCol = hdr.findIndex((h) => /\b(shift|time|hours|rota)\b/.test(h));
    if (dCol !== -1 && nCol !== -1 && sCol !== -1) {
      let runningHint = { ...hint };
      let lastDate: string | null = null;
      for (let i = r + 1; i < sheet.rows.length; i++) {
        const row = sheet.rows[i] ?? [];
        let dk = parseDateCell(row[dCol], runningHint, dateOrder);
        const rawName = (row[nCol]?.formattedValue ?? '').trim();
        const cellText = (row[sCol]?.formattedValue ?? '').trim();
        if (dk && rawName && cellText && !isAlwaysExcludedRowName(rawName)) {
          dk = rollSequentialDate(dk, lastDate);
          lastDate = dk;
          const p = parseDateKey(dk);
          runningHint = { year: p.year, month: p.month };
          results.push({ rawName, dateKey: dk, cellText });
        }
      }
      return results;
    }
  }

  return results;
}

function extractExplicitFourDigitYear(title: string): number | undefined {
  const m = title.match(/\b(20\d{2})\b/);
  return m ? Number(m[1]) : undefined;
}

/**
 * Parses all tabs from a spreadsheet into unified staff members and shifts.
 * - Resolves CLS to 11:30pm (Mon-Sat) and 11pm (Sun)
 * - Excludes EVENTS and non-staff summary rows
 * - Supports horizontal blocks, dual-row headers, stacked weeks, transposed & flat tables
 * - Handles year rollovers (e.g. Dec 2026 -> Jan 2027) within rows, across stacked blocks, and across tabs
 */
export function parseSpreadsheetTabs(
  spreadsheetTitle: string,
  tabs: RawSheetGrid[],
  fallbackYear: number = new Date().getFullYear(),
  dateOrder: DateOrder = 'DMY'
): ParsedSheetData {
  const staffMap = new Map<string, StaffMember>();
  const shiftMap = new Map<string, Shift>();
  const tabStats: TabParseStat[] = [];
  let parsedSheetCount = 0;

  // Pre-detect blocks across all tabs so we can reconcile cross-tab year rollovers
  // (e.g. when Google Sheets stamps year 2026 on Jan 2027 dates typed during 2026).
  const preparedTabs = tabs.map((sheet) => {
    const explicitYear = extractExplicitFourDigitYear(sheet.title);
    const blocks = detectHeaderBlocks(sheet, explicitYear ?? fallbackYear, dateOrder);

    // If the tab title explicitly specifies a 4-digit year (e.g. "Jan 2027"),
    // reconcile any unaligned block whose serial dates defaulted to explicitYear - 1.
    if (explicitYear !== undefined) {
      for (const block of blocks) {
        if (block.hasWeekdayAlignment) continue;
        const bounds = getDateMapBounds(block.dateCols);
        if (!bounds) continue;
        const minY = parseDateKey(bounds.min).year;
        const maxY = parseDateKey(bounds.max).year;
        if (minY === explicitYear - 1 && maxY === explicitYear - 1) {
          block.dateCols = shiftDateMapYears(block.dateCols, 1);
        }
      }
    }

    return { sheet, blocks, explicitYear };
  });

  const getTabDateBounds = (
    blocks: DetectedHeaderBlock[]
  ): { min: string; max: string } | null => {
    let min = '';
    let max = '';
    for (const b of blocks) {
      const bounds = getDateMapBounds(b.dateCols);
      if (!bounds) continue;
      if (!min || bounds.min < min) min = bounds.min;
      if (!max || bounds.max > max) max = bounds.max;
    }
    return min ? { min, max } : null;
  };

  const tryRollTabForward = (
    anchorMaxDate: string,
    tabEntry: (typeof preparedTabs)[number]
  ): boolean => {
    if (tabEntry.explicitYear !== undefined) return false;
    if (tabEntry.blocks.length === 0) return false;
    if (tabEntry.blocks.some((b) => b.hasWeekdayAlignment)) return false;

    const bounds = getTabDateBounds(tabEntry.blocks);
    if (!bounds || bounds.min >= anchorMaxDate) return false;

    const shiftedMin = shiftDateKeyYear(bounds.min, 1);
    if (!shiftedMin) return false;
    const gap = diffDays(anchorMaxDate, shiftedMin);
    if (gap >= -3 && gap <= 65) {
      for (const block of tabEntry.blocks) {
        block.dateCols = shiftDateMapYears(block.dateCols, 1);
      }
      return true;
    }
    return false;
  };

  // Pass A: Ascending tab order (e.g. Dec 2026 -> 28 Dec-3 Jan -> 4 Jan -> 11 Jan)
  let prevMaxDate: string | null = null;
  for (const entry of preparedTabs) {
    if (prevMaxDate) {
      tryRollTabForward(prevMaxDate, entry);
    }
    const bounds = getTabDateBounds(entry.blocks);
    if (bounds) {
      prevMaxDate = bounds.max;
    }
  }

  // Pass B: Descending tab order (newest tab on left, e.g. 11 Jan <- 4 Jan <- 28 Dec-3 Jan)
  let nextMaxDate: string | null = null;
  for (let i = preparedTabs.length - 1; i >= 0; i--) {
    const entry = preparedTabs[i];
    if (nextMaxDate) {
      tryRollTabForward(nextMaxDate, entry);
    }
    const bounds = getTabDateBounds(entry.blocks);
    if (bounds) {
      nextMaxDate = bounds.max;
    }
  }

  const registerShift = (rawName: string, dateKey: string, cellText: string, sheetTitle: string): boolean => {
    if (isAlwaysExcludedRowName(rawName)) return false;
    const normalizedName = normalizeStaffName(rawName);
    const staffId = makeStaffId(normalizedName);
    const shift = parseShiftCell(cellText, dateKey, staffId, normalizedName, sheetTitle);
    if (!shift) return false;

    if (!staffMap.has(staffId)) {
      const palette = STAFF_PALETTES[staffMap.size % STAFF_PALETTES.length];
      staffMap.set(staffId, {
        id: staffId,
        name: normalizedName,
        shortName: getShortName(normalizedName),
        initials: getInitials(normalizedName),
        palette,
      });
    }
    const canonicalStaff = staffMap.get(staffId)!;
    shift.staffName = canonicalStaff.name;
    shiftMap.set(shift.id, shift);
    return true;
  };

  for (const { sheet, blocks } of preparedTabs) {
    let tabShiftCount = 0;

    if (blocks.length > 0) {
      for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
        const block = blocks[bIdx];
        const nextBlockRow =
          bIdx + 1 < blocks.length
            ? blocks[bIdx + 1].headerRowIndex
            : sheet.rows.length;

        for (let r = block.dataStartRowIndex; r < nextBlockRow; r++) {
          const row = sheet.rows[r];
          if (!row || row.length === 0) continue;

          // Find leftmost non-empty name cell before the first date column
          let rawName = (row[block.nameColIndex]?.formattedValue ?? '').trim();
          if (!rawName && block.nameColIndex > 0) {
            for (let c = 0; c < block.nameColIndex; c++) {
              const candidate = (row[c]?.formattedValue ?? '').trim();
              if (candidate) {
                rawName = candidate;
                break;
              }
            }
          }
          if (!rawName || isAlwaysExcludedRowName(rawName)) continue;

          const normalizedName = normalizeStaffName(rawName);
          const staffId = makeStaffId(normalizedName);

          const rowShifts: Shift[] = [];
          for (const [colIdx, dateKey] of block.dateCols.entries()) {
            const cellText = (row[colIdx]?.formattedValue ?? '').trim();
            if (!cellText) continue;
            const shift = parseShiftCell(
              cellText,
              dateKey,
              staffId,
              normalizedName,
              sheet.title
            );
            if (shift) rowShifts.push(shift);
          }

          if (rowShifts.length === 0 && isSectionDividerName(normalizedName)) {
            continue;
          }
          if (rowShifts.length === 0) continue;

          if (!staffMap.has(staffId)) {
            const palette = STAFF_PALETTES[staffMap.size % STAFF_PALETTES.length];
            staffMap.set(staffId, {
              id: staffId,
              name: normalizedName,
              shortName: getShortName(normalizedName),
              initials: getInitials(normalizedName),
              palette,
            });
          }

          const canonicalStaff = staffMap.get(staffId)!;
          for (const shift of rowShifts) {
            shift.staffName = canonicalStaff.name;
            shiftMap.set(shift.id, shift);
            tabShiftCount++;
          }
        }
      }
    } else {
      // Try transposed or flat table layout
      const fallbackEntries = parseFallbackSheetLayouts(sheet, fallbackYear, dateOrder);
      for (const entry of fallbackEntries) {
        if (registerShift(entry.rawName, entry.dateKey, entry.cellText, sheet.title)) {
          tabShiftCount++;
        }
      }
    }

    if (tabShiftCount > 0) {
      parsedSheetCount++;
    }
    tabStats.push({
      title: sheet.title,
      shiftCount: tabShiftCount,
      warning: sheet.warning,
    });
  }

  const staff = Array.from(staffMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  staff.forEach((member, idx) => {
    member.palette = STAFF_PALETTES[idx % STAFF_PALETTES.length];
  });

  const shifts = Array.from(shiftMap.values()).sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.staffName.localeCompare(b.staffName);
  });

  return {
    spreadsheetTitle: spreadsheetTitle || 'Shift Schedule',
    sheetTitles: tabs.map((t) => t.title),
    parsedSheetCount,
    tabStats,
    staff,
    shifts,
    minDate: shifts.length > 0 ? shifts[0].date : null,
    maxDate: shifts.length > 0 ? shifts[shifts.length - 1].date : null,
  };
}

// --- Hours Summary & Active Staff Calculations ---

/**
 * Returns only staff members who have at least one shift within [startDate, endDate].
 * Preserves canonical staff ordering so staff removed from later weeks/months aren't listed.
 */
export function getActiveStaffForRange(
  staff: StaffMember[],
  shifts: Shift[],
  startDate?: string,
  endDate?: string
): StaffMember[] {
  const activeIds = new Set<string>();
  for (const s of shifts) {
    if (startDate && s.date < startDate) continue;
    if (endDate && s.date > endDate) continue;
    activeIds.add(s.staffId);
  }
  return staff.filter((member) => activeIds.has(member.id));
}

export function calculateStaffHours(
  staff: StaffMember[],
  shifts: Shift[],
  filter?: { startDate?: string; endDate?: string; staffIds?: Set<string> }
): StaffHoursSummary[] {
  const filteredShifts = shifts.filter((s) => {
    if (filter?.startDate && s.date < filter.startDate) return false;
    if (filter?.endDate && s.date > filter.endDate) return false;
    if (filter?.staffIds && !filter.staffIds.has(s.staffId)) return false;
    return true;
  });

  const byStaff = new Map<string, Shift[]>();
  for (const s of filteredShifts) {
    const list = byStaff.get(s.staffId) ?? [];
    list.push(s);
    byStaff.set(s.staffId, list);
  }

  const summaries: StaffHoursSummary[] = staff
    .filter((m) => !filter?.staffIds || filter.staffIds.has(m.id))
    .map((member) => {
      const memberShifts = byStaff.get(member.id) ?? [];
      const totalHours =
        Math.round(
          memberShifts.reduce((acc, s) => acc + s.hours, 0) * 100
        ) / 100;
      const shiftCount = memberShifts.length;
      const averageHours =
        shiftCount > 0
          ? Math.round((totalHours / shiftCount) * 10) / 10
          : 0;
      const closeShiftCount = memberShifts.filter((s) => s.isCloseShift).length;
      return {
        staff: member,
        totalHours,
        shiftCount,
        averageHours,
        closeShiftCount,
        shifts: memberShifts,
      };
    });

  return summaries.sort((a, b) => {
    if (b.totalHours !== a.totalHours) return b.totalHours - a.totalHours;
    return a.staff.name.localeCompare(b.staff.name);
  });
}

// --- Formatting Helpers ---

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SINGLE_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const FULL_WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded.toFixed(1).replace(/\.0$/, '')}h`;
}

export function formatHoursLong(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  const numStr = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
  return `${numStr} ${rounded === 1 ? 'hr' : 'hrs'}`;
}

export function formatWeekRange(weekStartKey: string): string {
  const start = parseDateKey(weekStartKey);
  const endKey = addDays(weekStartKey, 6);
  const end = parseDateKey(endKey);
  if (start.month === end.month && start.year === end.year) {
    return `${start.day}–${end.day} ${SHORT_MONTHS[start.month - 1]} ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${SHORT_MONTHS[start.month - 1]} – ${end.day} ${SHORT_MONTHS[end.month - 1]} ${start.year}`;
  }
  return `${start.day} ${SHORT_MONTHS[start.month - 1]} ${start.year} – ${end.day} ${SHORT_MONTHS[end.month - 1]} ${end.year}`;
}

export function formatMonthTitle(year: number, month: number): string {
  return `${FULL_MONTHS[month - 1]} ${year}`;
}

export function formatFullDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const dow = getDayOfWeek(dateKey);
  return `${FULL_WEEKDAYS[dow]}, ${day} ${SHORT_MONTHS[month - 1]} ${year}`;
}

export function formatShortDayHeader(dateKey: string): {
  weekdayShort: string;
  weekdayInitial: string;
  dayNum: number;
  monthShort: string;
} {
  const { month, day } = parseDateKey(dateKey);
  const dow = getDayOfWeek(dateKey);
  return {
    weekdayShort: SHORT_WEEKDAYS[dow],
    weekdayInitial: SINGLE_WEEKDAYS[dow],
    dayNum: day,
    monthShort: SHORT_MONTHS[month - 1],
  };
}

export function pickInitialDate(shifts: Shift[], todayKey: string = getTodayKey()): string {
  if (shifts.length === 0) return todayKey;

  const todayWeekStart = getWeekStart(todayKey);
  const todayWeekEnd = addDays(todayWeekStart, 6);
  const hasThisWeek = shifts.some(
    (s) => s.date >= todayWeekStart && s.date <= todayWeekEnd
  );
  if (hasThisWeek) return todayKey;

  const todayMs = Date.UTC(
    parseDateKey(todayKey).year,
    parseDateKey(todayKey).month - 1,
    parseDateKey(todayKey).day
  );
  let bestDate = shifts[0].date;
  let bestDist = Infinity;

  for (const s of shifts) {
    const p = parseDateKey(s.date);
    const ms = Date.UTC(p.year, p.month - 1, p.day);
    const dist = Math.abs(ms - todayMs);
    if (dist < bestDist) {
      bestDist = dist;
      bestDate = s.date;
    }
  }
  return bestDate;
}
