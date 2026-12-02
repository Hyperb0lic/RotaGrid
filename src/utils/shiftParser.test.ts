import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStaffHours,
  extractDateHint,
  formatHours,
  getActiveStaffForRange,
  getCloseTimeMinutes,
  getMonthGridDays,
  getWeekDays,
  getWeekStart,
  isAlwaysExcludedRowName,
  parseDateCell,
  parseShiftCell,
  parseSpreadsheetTabs,
  serialDateToDateKey,
} from './shiftParser';
import type { RawSheetCell, RawSheetGrid } from '../types/shifts';

const c = (formattedValue: string): RawSheetCell => ({ formattedValue });

test('CLS close time resolves to 11:30pm Mon-Sat and 11pm Sun', () => {
  // 2026-11-16 is Monday (1), 2026-11-21 is Saturday (6), 2026-11-22 is Sunday (0)
  assert.equal(getCloseTimeMinutes(1), 23 * 60 + 30);
  assert.equal(getCloseTimeMinutes(6), 23 * 60 + 30);
  assert.equal(getCloseTimeMinutes(0), 23 * 60);

  const monClose = parseShiftCell('6-CLS', '2026-11-16', 'ben', 'Ben', 'Week 1');
  assert.ok(monClose);
  assert.equal(monClose.displayRange, '6pm-11:30pm');
  assert.equal(monClose.hours, 5.5);
  assert.equal(monClose.isCloseShift, true);

  const satClose = parseShiftCell('5:30pm - close', '2026-11-21', 'ben', 'Ben', 'Week 1');
  assert.ok(satClose);
  assert.equal(satClose.displayRange, '5:30pm-11:30pm');
  assert.equal(satClose.hours, 6);

  const sunClose = parseShiftCell('6-CLS', '2026-11-22', 'ben', 'Ben', 'Week 1');
  assert.ok(sunClose);
  assert.equal(sunClose.displayRange, '6pm-11pm');
  assert.equal(sunClose.hours, 5);
  assert.equal(sunClose.isCloseShift, true);
});

test('parses 12h, 24h, daytime, evening, and split shift formats accurately', () => {
  const day = parseShiftCell('12-6', '2026-11-16', 's1', 'Sarah', 'T1');
  assert.ok(day);
  assert.equal(day.displayRange, '12pm-6pm');
  assert.equal(day.hours, 6);

  const morning = parseShiftCell('11-5', '2026-11-16', 's1', 'Sarah', 'T1');
  assert.ok(morning);
  assert.equal(morning.displayRange, '11am-5pm');
  assert.equal(morning.hours, 6);

  const military = parseShiftCell('17:30-23:30', '2026-11-17', 's1', 'Sarah', 'T1');
  assert.ok(military);
  assert.equal(military.displayRange, '5:30pm-11:30pm');
  assert.equal(military.hours, 6);

  const split = parseShiftCell('12-3 / 6-CLS', '2026-11-18', 's1', 'Sarah', 'T1');
  assert.ok(split);
  assert.equal(split.displayRange, '12pm-3pm / 6pm-11:30pm');
  assert.equal(split.hours, 8.5);
  assert.equal(split.segments.length, 2);

  const offCell = parseShiftCell('OFF', '2026-11-18', 's1', 'Sarah', 'T1');
  assert.equal(offCell, null);

  const holCell = parseShiftCell('HOLIDAY', '2026-11-18', 's1', 'Sarah', 'T1');
  assert.equal(holCell, null);
});

test('explicitly excludes EVENTS and non-staff summary rows', () => {
  assert.equal(isAlwaysExcludedRowName('EVENTS'), true);
  assert.equal(isAlwaysExcludedRowName('Events'), true);
  assert.equal(isAlwaysExcludedRowName('Pub Events'), true);
  assert.equal(isAlwaysExcludedRowName('TOTAL HOURS'), true);
  assert.equal(isAlwaysExcludedRowName('Notes'), true);
  assert.equal(isAlwaysExcludedRowName('Ben'), false);
  assert.equal(isAlwaysExcludedRowName('Evan'), false);
});

test('parses Sheets serial dates, UK dates, and tab hints accurately', () => {
  // 46342 = 2026-11-16 in Google Sheets serial date system (days since 1899-12-30)
  const serialKey = serialDateToDateKey(46342);
  assert.equal(serialKey, '2026-11-16');

  const serialCell: RawSheetCell = {
    formattedValue: '16/11/2026',
    numberValue: 46342,
    isDateFormat: true,
  };
  assert.equal(parseDateCell(serialCell, { year: 2026 }), '2026-11-16');
  assert.equal(parseDateCell(c('Mon 16/11'), { year: 2026 }), '2026-11-16');
  assert.equal(parseDateCell(c('22 Nov'), { year: 2026 }), '2026-11-22');

  const hint = extractDateHint('W/C 16 Nov 2026', 2025);
  assert.equal(hint.year, 2026);
  assert.equal(hint.month, 11);
  assert.equal(hint.anchorDate, '2026-11-16');
});

test('parses multiple tabs including dual-row headers, stacked weeks, CLS, and excludes EVENTS', () => {
  const tab1: RawSheetGrid = {
    title: 'W/C 16 Nov 2026',
    rows: [
      [c(''), c('Mon'), c('Tue'), c('Wed'), c('Thu'), c('Fri'), c('Sat'), c('Sun'), c('Total')],
      [c('Staff'), c('16/11'), c('17/11'), c('18/11'), c('19/11'), c('20/11'), c('21/11'), c('22/11'), c('Hrs')],
      [c('EVENTS'), c('Quiz Night 7-10'), c(''), c('Open Mic 6-11'), c(''), c('DJ 8-CLS'), c('Live Band'), c('Roast 12-6'), c('')],
      [c('Sarah'), c('6-CLS'), c('OFF'), c('12-6'), c(''), c('5-CLS'), c(''), c('6-CLS'), c('23')],
      [c('BEN'), c('12-6'), c('6-CLS'), c(''), c('6-CLS'), c('OFF'), c('12-CLS'), c(''), c('28.5')],
      [c('Total Hours'), c('11.5'), c('5.5'), c('6'), c('5.5'), c('6.5'), c('11.5'), c('5'), c('51.5')],
    ],
  };

  const tab2: RawSheetGrid = {
    title: 'W/C 23 Nov 2026',
    rows: [
      [c('Name'), c('Mon 23 Nov'), c('Tue 24 Nov'), c('Wed 25 Nov'), c('Thu 26 Nov'), c('Fri 27 Nov'), c('Sat 28 Nov'), c('Sun 29 Nov')],
      [c('Events'), c(''), c('Trivia 6-10'), c(''), c(''), c(''), c(''), c('')],
      [c('sarah'), c('12-6'), c(''), c('6-CLS'), c(''), c(''), c(''), c('12-6')],
      [c('Ben'), c(''), c('12-6'), c(''), c(''), c('6-CLS'), c(''), c('5-CLS')],
    ],
  };

  const parsed = parseSpreadsheetTabs('Pub Rota', [tab1, tab2], 2026);

  assert.equal(parsed.parsedSheetCount, 2);
  // Only Ben and Sarah — EVENTS and Total Hours excluded!
  assert.deepEqual(
    parsed.staff.map((s) => s.name),
    ['Ben', 'Sarah']
  );

  // Verify Sarah's Sunday CLS shift is 5h (6pm-11pm) and Monday CLS is 5.5h (6pm-11:30pm)
  const sarahMon = parsed.shifts.find((s) => s.staffName === 'Sarah' && s.date === '2026-11-16');
  const sarahSun = parsed.shifts.find((s) => s.staffName === 'Sarah' && s.date === '2026-11-22');
  assert.equal(sarahMon?.displayRange, '6pm-11:30pm');
  assert.equal(sarahMon?.hours, 5.5);
  assert.equal(sarahSun?.displayRange, '6pm-11pm');
  assert.equal(sarahSun?.hours, 5);

  // Check total hours across both tabs
  const allHours = calculateStaffHours(parsed.staff, parsed.shifts);
  const benSummary = allHours.find((h) => h.staff.name === 'Ben');
  const sarahSummary = allHours.find((h) => h.staff.name === 'Sarah');

  // Ben: Tab1 (6 + 5.5 + 5.5 + 11.5 = 28.5) + Tab2 (6 + 5.5 + 6 = 17.5) = 46h
  assert.equal(benSummary?.totalHours, 46);
  // Sarah: Tab1 (5.5 + 6 + 6.5 + 5 = 23) + Tab2 (6 + 5.5 + 6 = 17.5) = 40.5h
  assert.equal(sarahSummary?.totalHours, 40.5);
  assert.equal(formatHours(sarahSummary!.totalHours), '40.5h');
});

test('week and month calendar grid helpers align to Monday starts', () => {
  // 2026-11-20 is Friday -> Monday is 2026-11-16
  assert.equal(getWeekStart('2026-11-20'), '2026-11-16');
  const week = getWeekDays('2026-11-20');
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-11-16');
  assert.equal(week[6], '2026-11-22');

  const novGrid = getMonthGridDays(2026, 11);
  assert.equal(novGrid.length % 7, 0);
  // Nov 1, 2026 is a Sunday -> grid starts Monday Oct 26, 2026
  assert.equal(novGrid[0].dateKey, '2026-10-26');
  assert.equal(novGrid[0].inCurrentMonth, false);
  assert.equal(novGrid[6].dateKey, '2026-11-01');
  assert.equal(novGrid[6].inCurrentMonth, true);
});

test('imports multi-tab .xlsx workbooks with date serial cells, CLS, and excludes EVENTS', async () => {
  const XLSX = await import('xlsx');
  const { parseWorkbookBuffer } = await import('./xlsxImport');

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.aoa_to_sheet([
    ['Staff', 'Mon 16/11', 'Tue 17/11', 'Wed 18/11', 'Thu 19/11', 'Fri 20/11', 'Sat 21/11', 'Sun 22/11'],
    ['EVENTS', 'Quiz 7-10', '', '', '', 'DJ', '', 'Roast'],
    ['Alex', '6-CLS', '', '12-6', '', '', '5-CLS', '6-CLS'],
  ]);
  // Set B1 as a real numeric date cell (46342 = 2026-11-16) with date number format
  ws1['B1'] = { t: 'n', v: 46342, z: 'dd/mm/yyyy', w: '16/11/2026' };
  XLSX.utils.book_append_sheet(wb, ws1, 'WC 16 Nov 2026');

  const ws2 = XLSX.utils.aoa_to_sheet([
    ['Staff', 'Mon 23 Nov', 'Tue 24 Nov', 'Wed 25 Nov', 'Thu 26 Nov', 'Fri 27 Nov', 'Sat 28 Nov', 'Sun 29 Nov'],
    ['Alex', '12-6', '', '', '', '', '', ''],
  ]);
  XLSX.utils.book_append_sheet(wb, ws2, 'WC 23 Nov 2026');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const parsed = parseWorkbookBuffer(out, 'Rota Export.xlsx');

  assert.equal(parsed.spreadsheetTitle, 'Rota Export');
  assert.equal(parsed.parsedSheetCount, 2);
  assert.deepEqual(
    parsed.staff.map((s) => s.name),
    ['Alex']
  );

  const mon = parsed.shifts.find((s) => s.date === '2026-11-16');
  const sun = parsed.shifts.find((s) => s.date === '2026-11-22');
  assert.equal(mon?.displayRange, '6pm-11:30pm');
  assert.equal(mon?.hours, 5.5);
  assert.equal(sun?.displayRange, '6pm-11pm');
  assert.equal(sun?.hours, 5);

  const hours = calculateStaffHours(parsed.staff, parsed.shifts);
  // 5.5 + 6 + 6.5 + 5 + 6 = 29h
  assert.equal(hours[0].totalHours, 29);
});

test('parses gviz JSONP Date(Y,M,D) payloads, table.cols headers, role tags, and transposed layouts', async () => {
  const { convertGvizPayloadToRows } = await import('../services/gvizJsonp');

  const gvizPayload = {
    status: 'ok',
    table: {
      cols: [
        { label: 'Staff' },
        { label: 'Mon 16/11/2026' },
        { label: 'Sun 22/11/2026' },
      ],
      rows: [
        { c: [{ v: 'EVENTS' }, { v: 'Quiz 7-10' }, { v: 'Roast' }] },
        { c: [{ v: 'Ben' }, { v: 'Bar 6-CLS' }, { v: '5-CLS (MOD)' }] },
      ],
    },
  };

  const rows = convertGvizPayloadToRows(gvizPayload);
  const parsed = parseSpreadsheetTabs('Live gviz', [{ title: 'First Tab', rows }], 2026);
  assert.deepEqual(
    parsed.staff.map((s) => s.name),
    ['Ben']
  );
  const mon = parsed.shifts.find((s) => s.date === '2026-11-16');
  const sun = parsed.shifts.find((s) => s.date === '2026-11-22');
  assert.equal(mon?.displayRange, '6pm-11:30pm');
  assert.equal(mon?.hours, 5.5);
  assert.equal(sun?.displayRange, '5pm-11pm');
  assert.equal(sun?.hours, 6);

  // Also test gviz Date(YYYY, M, D) cells in transposed layout (dates down Column 0)
  const transposedPayload = {
    status: 'ok',
    table: {
      cols: [],
      rows: [
        { c: [{ v: 'Date' }, { v: 'EVENTS' }, { v: 'Chloe' }] },
        { c: [{ v: 'Date(2026,10,16)', f: '16/11/2026' }, { v: 'Quiz' }, { v: '6-CLS' }] },
        { c: [{ v: 'Date(2026,10,22)', f: '22/11/2026' }, { v: 'Roast' }, { v: '6-CLS' }] },
      ],
    },
  };
  const transposedRows = convertGvizPayloadToRows(transposedPayload);
  const transposedParsed = parseSpreadsheetTabs('Transposed', [{ title: 'Nov', rows: transposedRows }], 2026);
  assert.deepEqual(
    transposedParsed.staff.map((s) => s.name),
    ['Chloe']
  );
  assert.equal(transposedParsed.shifts.length, 2);
  assert.equal(transposedParsed.shifts[0].displayRange, '6pm-11:30pm');
  assert.equal(transposedParsed.shifts[1].displayRange, '6pm-11pm');
});

test('getXlsxExportUrl uses direct /spreadsheets/export endpoint to avoid opening Sheets app', async () => {
  const { getXlsxExportUrl } = await import('../services/gvizJsonp');
  const id = '1s5wgTm8nQzmBW0A_Eet_gZLP4FGFTWFGds-BNb0IKTs';
  assert.equal(
    getXlsxExportUrl(id),
    `https://docs.google.com/spreadsheets/export?id=${id}&exportFormat=xlsx`
  );
  assert.equal(
    getXlsxExportUrl(id, 1),
    `https://docs.google.com/spreadsheets/u/1/export?id=${id}&exportFormat=xlsx`
  );
  assert.equal(getXlsxExportUrl(id).includes('/spreadsheets/d/'), false);
});

test('getActiveStaffForRange excludes staff removed from later weeks and months', () => {
  const novWeek: RawSheetGrid = {
    title: 'W/C 16 Nov 2026',
    rows: [
      [c('Staff'), c('Mon 16/11'), c('Tue 17/11')],
      [c('Alice'), c('6-CLS'), c('')],
      [c('Ben'), c('12-6'), c('6-CLS')],
    ],
  };
  const decWeek: RawSheetGrid = {
    title: 'W/C 7 Dec 2026',
    rows: [
      [c('Staff'), c('Mon 07/12'), c('Tue 08/12')],
      [c('Ben'), c('12-6'), c('6-CLS')],
    ],
  };

  const parsed = parseSpreadsheetTabs('Rota', [novWeek, decWeek], 2026);
  assert.deepEqual(
    parsed.staff.map((s) => s.name),
    ['Alice', 'Ben']
  );

  // Nov week & Nov month include both Alice and Ben
  assert.deepEqual(
    getActiveStaffForRange(parsed.staff, parsed.shifts, '2026-11-16', '2026-11-22').map((s) => s.name),
    ['Alice', 'Ben']
  );
  assert.deepEqual(
    getActiveStaffForRange(parsed.staff, parsed.shifts, '2026-11-01', '2026-11-30').map((s) => s.name),
    ['Alice', 'Ben']
  );

  // Dec week & Dec month exclude Alice (removed from later weeks/months)
  assert.deepEqual(
    getActiveStaffForRange(parsed.staff, parsed.shifts, '2026-12-07', '2026-12-13').map((s) => s.name),
    ['Ben']
  );
  assert.deepEqual(
    getActiveStaffForRange(parsed.staff, parsed.shifts, '2026-12-01', '2026-12-31').map((s) => s.name),
    ['Ben']
  );

  // Empty week returns no staff
  assert.deepEqual(
    getActiveStaffForRange(parsed.staff, parsed.shifts, '2027-01-04', '2027-01-10'),
    []
  );
});


