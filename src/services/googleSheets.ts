import type { DateOrder, ParsedSheetData, RawSheetCell, RawSheetGrid } from '../types/shifts';
import { parseSpreadsheetTabs } from '../utils/shiftParser';

export const DEFAULT_SPREADSHEET_ID =
  '1s5wgTm8nQzmBW0A_Eet_gZLP4FGFTWFGds-BNb0IKTs';

export const DEFAULT_SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1s5wgTm8nQzmBW0A_Eet_gZLP4FGFTWFGds-BNb0IKTs/edit?usp=drivesdk';

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

interface SheetsApiCell {
  formattedValue?: string;
  effectiveValue?: {
    numberValue?: number;
    stringValue?: string;
  };
  effectiveFormat?: {
    numberFormat?: {
      type?: string;
    };
  };
}

interface SheetsApiResponse {
  properties?: {
    title?: string;
  };
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
    };
    data?: Array<{
      rowData?: Array<{
        values?: SheetsApiCell[];
      }>;
    }>;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

/**
 * Fetches ALL tabs/pages from the target Google Spreadsheet in a single compact
 * Google Sheets v4 request (including formatted values and date serial numbers)
 * and parses them into normalized staff members and shifts.
 */
export async function fetchAllSpreadsheetPages(
  accessToken: string,
  spreadsheetId: string = DEFAULT_SPREADSHEET_ID,
  dateOrder: DateOrder = 'DMY'
): Promise<ParsedSheetData> {
  const fields = encodeURIComponent(
    'properties.title,sheets(properties(sheetId,title),data.rowData.values(formattedValue,effectiveValue,effectiveFormat.numberFormat.type))'
  );
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?includeGridData=true&fields=${fields}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    let apiMessage = '';
    try {
      const errJson = (await response.json()) as SheetsApiResponse;
      apiMessage = errJson.error?.message ?? '';
    } catch {
      // ignore json parse failure
    }

    if (response.status === 401) {
      throw new SheetsApiError(
        'Your Google session expired. Please sign in again to refresh shifts.',
        401
      );
    }
    if (response.status === 403) {
      throw new SheetsApiError(
        apiMessage ||
          'Your Google account does not have permission to view this spreadsheet.',
        403
      );
    }
    if (response.status === 404) {
      throw new SheetsApiError(
        'Spreadsheet not found. Verify the link and make sure your account has access.',
        404
      );
    }
    throw new SheetsApiError(
      apiMessage || `Failed to load spreadsheet (HTTP ${response.status}).`,
      response.status
    );
  }

  const data = (await response.json()) as SheetsApiResponse;
  const spreadsheetTitle = data.properties?.title || 'Shift Rota';
  const rawTabs: RawSheetGrid[] = [];

  for (const sheet of data.sheets ?? []) {
    const title = sheet.properties?.title || 'Untitled';
    const rowData = sheet.data?.[0]?.rowData ?? [];
    const rows: RawSheetCell[][] = rowData.map((row) =>
      (row.values ?? []).map((cell): RawSheetCell => {
        const formatType = cell.effectiveFormat?.numberFormat?.type;
        const isDateFormat =
          formatType === 'DATE' || formatType === 'DATE_TIME';
        return {
          formattedValue: cell.formattedValue ?? '',
          numberValue: cell.effectiveValue?.numberValue,
          isDateFormat,
        };
      })
    );
    rawTabs.push({ title, rows });
  }

  return parseSpreadsheetTabs(
    spreadsheetTitle,
    rawTabs,
    new Date().getFullYear(),
    dateOrder
  );
}
