import * as XLSX from 'xlsx';
import type { DateOrder, ParsedSheetData, RawSheetCell, RawSheetGrid } from '../types/shifts';
import { parseSpreadsheetTabs } from './shiftParser';

/**
 * Parses an .xlsx, .xls, or .csv ArrayBuffer (e.g. exported from Google Sheets via
 * File -> Download -> Microsoft Excel (.xlsx)) across ALL worksheets using the exact
 * same multi-tab shift parser as live Google Sheets sync.
 */
function isExcelDateFormat(fmt: unknown): boolean {
  if (typeof fmt === 'number') {
    return (fmt >= 14 && fmt <= 22) || (fmt >= 27 && fmt <= 36) || (fmt >= 50 && fmt <= 58);
  }
  if (typeof fmt !== 'string') return false;
  const cleaned = fmt
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\\./g, '')
    .toLowerCase();
  if (!cleaned || cleaned === 'general' || cleaned === '@') return false;
  // Contains day/month/year tokens (and isn't solely a duration/clock time without date parts)
  return /[dy]/.test(cleaned) || (/m/.test(cleaned) && !/[hs]/.test(cleaned));
}

export function parseWorkbookBuffer(
  buffer: ArrayBuffer,
  fileName: string = 'Imported Rota',
  dateOrder: DateOrder = 'DMY'
): ParsedSheetData {
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: false,
    cellNF: true,
    cellText: true,
  });

  const tabs: RawSheetGrid[] = [];

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    if (!ws || !ws['!ref']) continue;

    const range = XLSX.utils.decode_range(ws['!ref']);
    const rows: RawSheetCell[][] = [];

    for (let r = range.s.r; r <= range.e.r; r++) {
      const rowCells: RawSheetCell[] = [];
      let hasAnyValue = false;

      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr] as XLSX.CellObject | undefined;
        if (!cell || cell.v === undefined || cell.v === null) {
          rowCells.push({ formattedValue: '' });
          continue;
        }

        hasAnyValue = true;
        const formattedValue =
          typeof cell.w === 'string' && cell.w.length > 0
            ? cell.w
            : String(cell.v);

        let isDateFormat = false;
        let numberValue: number | undefined;

        if (cell.t === 'n' && typeof cell.v === 'number') {
          numberValue = cell.v;
          if (isExcelDateFormat(cell.z)) {
            isDateFormat = true;
          }
        } else if (cell.t === 'd' && cell.v instanceof Date) {
          const utcMs = Date.UTC(
            cell.v.getUTCFullYear(),
            cell.v.getUTCMonth(),
            cell.v.getUTCDate()
          );
          const epochMs = Date.UTC(1899, 11, 30);
          numberValue = Math.round((utcMs - epochMs) / 86400000);
          isDateFormat = true;
        }

        rowCells.push({
          formattedValue,
          numberValue,
          isDateFormat,
        });
      }

      rows.push(hasAnyValue ? rowCells : []);
    }

    tabs.push({ title: sheetName, rows });
  }

  const cleanTitle = fileName.replace(/\.(xlsx|xls|csv)$/i, '') || 'Imported Rota';
  return parseSpreadsheetTabs(cleanTitle, tabs, new Date().getFullYear(), dateOrder);
}
