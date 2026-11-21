import type { RawSheetCell, RawSheetGrid } from '../types/shifts';
import { parseSpreadsheetTabs } from '../utils/shiftParser';

const cell = (formattedValue: string): RawSheetCell => ({ formattedValue });

/**
 * Deterministic multi-tab raw spreadsheet grids structured identically to a real
 * hospitality Google Sheet rota (including CLS shifts, EVENTS rows, and totals).
 * Runs through the exact same `parseSpreadsheetTabs` parser as live Google Sheets.
 */
export const SAMPLE_RAW_TABS: RawSheetGrid[] = [
  {
    title: 'W/C 9 Nov 2026',
    rows: [
      [cell('Staff'), cell('Mon 09/11'), cell('Tue 10/11'), cell('Wed 11/11'), cell('Thu 12/11'), cell('Fri 13/11'), cell('Sat 14/11'), cell('Sun 15/11')],
      [cell('EVENTS'), cell('Pub Quiz 7-10'), cell(''), cell('Open Mic 7-11'), cell(''), cell('DJ Night 8-CLS'), cell('Live Acoustic'), cell('Sunday Roast')],
      [cell('Ben'), cell('12-6'), cell('6-CLS'), cell('OFF'), cell('6-CLS'), cell('5-CLS'), cell(''), cell('12-6')],
      [cell('Hannah'), cell('6-CLS'), cell('12-6'), cell('6-CLS'), cell('OFF'), cell('12-6'), cell('5-CLS'), cell('OFF')],
      [cell('Liam'), cell('OFF'), cell('6-CLS'), cell('12-6'), cell('5-CLS'), cell('6-CLS'), cell('12-6'), cell('5-CLS')],
      [cell('Chloe'), cell('11-5'), cell('OFF'), cell('5-CLS'), cell('12-6'), cell('OFF'), cell('6-CLS'), cell('12-5')],
      [cell('Marcus'), cell('5-CLS'), cell('12-5'), cell('OFF'), cell('6-CLS'), cell('12-6'), cell('6-CLS'), cell('6-CLS')],
      [cell('Priya'), cell('OFF'), cell('5-CLS'), cell('11-5'), cell('OFF'), cell('6-CLS'), cell('12-6'), cell('11-5')],
      [cell('Tom'), cell('12-5'), cell('OFF'), cell('6-CLS'), cell('11-5'), cell('5-CLS'), cell('OFF'), cell('6-CLS')],
      [cell('Total Hours'), cell('33.5'), cell('34'), cell('34'), cell('29.5'), cell('36'), cell('36'), cell('33')],
    ],
  },
  {
    title: 'W/C 16 Nov 2026',
    rows: [
      [cell(''), cell('Mon'), cell('Tue'), cell('Wed'), cell('Thu'), cell('Fri'), cell('Sat'), cell('Sun')],
      [cell('Name'), cell('16/11'), cell('17/11'), cell('18/11'), cell('19/11'), cell('20/11'), cell('21/11'), cell('22/11')],
      [cell('EVENTS'), cell('Quiz Night 7-10'), cell('Private Hire 6-11'), cell(''), cell('Wine Tasting'), cell('Friday DJ'), cell('Match Day'), cell('Roast 12-5')],
      [cell('Ben'), cell('6-CLS'), cell('12-6'), cell('6-CLS'), cell('OFF'), cell('12-6'), cell('5-CLS'), cell('6-CLS')],
      [cell('Hannah'), cell('12-6'), cell('6-CLS'), cell('OFF'), cell('5-CLS'), cell('6-CLS'), cell('12-6'), cell('12-5')],
      [cell('Liam'), cell('5-CLS'), cell('OFF'), cell('12-6'), cell('6-CLS'), cell('5-CLS'), cell('6-CLS'), cell('OFF')],
      [cell('Chloe'), cell('OFF'), cell('11-5'), cell('5-CLS'), cell('12-6'), cell('6-CLS'), cell('OFF'), cell('11-5')],
      [cell('Marcus'), cell('12-5'), cell('5-CLS'), cell('OFF'), cell('6-CLS'), cell('OFF'), cell('12-6'), cell('5-CLS')],
      [cell('Priya'), cell('6-CLS'), cell('OFF'), cell('11-5'), cell('12-5'), cell('5-CLS'), cell('6-CLS'), cell('12-6')],
      [cell('Tom'), cell('OFF'), cell('6-CLS'), cell('6-CLS'), cell('OFF'), cell('12-5'), cell('5-CLS'), cell('6-CLS')],
      [cell('TOTAL'), cell('30'), cell('34.5'), cell('30'), cell('30'), cell('35'), cell('36'), cell('32')],
    ],
  },
  {
    title: 'W/C 23 Nov 2026',
    rows: [
      [cell('Staff'), cell('Mon 23 Nov'), cell('Tue 24 Nov'), cell('Wed 25 Nov'), cell('Thu 26 Nov'), cell('Fri 27 Nov'), cell('Sat 28 Nov'), cell('Sun 29 Nov')],
      [cell('EVENTS'), cell('Pub Quiz'), cell(''), cell('Jazz Trio 7-11'), cell(''), cell('Late Bar'), cell('Private Party'), cell('Roast')],
      [cell('Ben'), cell('12-6'), cell('OFF'), cell('5-CLS'), cell('6-CLS'), cell('6-CLS'), cell('12-6'), cell('OFF')],
      [cell('Hannah'), cell('5-CLS'), cell('12-6'), cell('OFF'), cell('12-6'), cell('5-CLS'), cell('6-CLS'), cell('6-CLS')],
      [cell('Liam'), cell('OFF'), cell('6-CLS'), cell('12-6'), cell('OFF'), cell('12-6'), cell('5-CLS'), cell('12-6')],
      [cell('Chloe'), cell('12-5'), cell('5-CLS'), cell('6-CLS'), cell('11-5'), cell('OFF'), cell('12-6'), cell('5-CLS')],
      [cell('Marcus'), cell('6-CLS'), cell('12-5'), cell('OFF'), cell('5-CLS'), cell('6-CLS'), cell('OFF'), cell('11-5')],
      [cell('Priya'), cell('OFF'), cell('6-CLS'), cell('11-5'), cell('6-CLS'), cell('12-5'), cell('6-CLS'), cell('OFF')],
      [cell('Tom'), cell('6-CLS'), cell('OFF'), cell('6-CLS'), cell('12-5'), cell('5-CLS'), cell('5-CLS'), cell('6-CLS')],
    ],
  },
];

export function getSampleParsedData() {
  return parseSpreadsheetTabs('Sample Venue Rota (3 Pages)', SAMPLE_RAW_TABS, 2026);
}
