import type { RawSheetCell, RawSheetGrid } from '../types/shifts';
import { DEFAULT_SPREADSHEET_ID } from './googleSheets';

interface GvizCell {
  v?: string | number | boolean | null;
  f?: string | null;
}

interface GvizResponse {
  status?: string;
  errors?: Array<{ message?: string; detailed_message?: string }>;
  table?: {
    cols?: Array<{ id?: string; label?: string; type?: string }>;
    rows?: Array<{ c?: Array<GvizCell | null> }>;
  };
}

/**
 * Generates a short fingerprint of the first several rows to detect when Google's
 * gviz endpoint silently falls back to the first tab for an unknown tab name.
 */
export function fingerprintGridRows(rows: RawSheetCell[][]): string {
  return (
    `${rows.length}|` +
    rows
      .slice(0, 8)
      .map((r) =>
        (r ?? [])
          .slice(0, 10)
          .map((c) => c?.formattedValue ?? '')
          .join('\t')
      )
      .join('\n')
  );
}

/**
 * Converts a Google Visualization (gviz/tq) JSON payload into RawSheetCell rows,
 * preserving gviz `Date(YYYY, M, D)` strings and non-empty `table.cols` header rows.
 */
export function convertGvizPayloadToRows(payload: GvizResponse): RawSheetCell[][] {
  const rows: RawSheetCell[][] = [];

  const cols = payload.table?.cols ?? [];
  const hasColLabels = cols.some((c) => Boolean(c?.label && c.label.trim()));

  const dataRows: RawSheetCell[][] = (payload.table?.rows ?? []).map((r) =>
    (r.c ?? []).map((cell): RawSheetCell => {
      if (!cell) return { formattedValue: '' };
      if (typeof cell.v === 'string' && cell.v.startsWith('Date(')) {
        return { formattedValue: cell.v };
      }
      if (cell.f !== undefined && cell.f !== null && String(cell.f).trim() !== '') {
        return {
          formattedValue: String(cell.f),
          numberValue: typeof cell.v === 'number' ? cell.v : undefined,
        };
      }
      if (cell.v !== undefined && cell.v !== null) {
        return {
          formattedValue: String(cell.v),
          numberValue: typeof cell.v === 'number' ? cell.v : undefined,
        };
      }
      return { formattedValue: '' };
    })
  );

  // If Google hoisted row 1 into table.cols[].label (not duplicated in rows[0]), prepend it
  if (hasColLabels) {
    const labelRow: RawSheetCell[] = cols.map((c) => ({
      formattedValue: (c?.label ?? '').trim(),
    }));
    const firstRowSig = (dataRows[0] ?? [])
      .map((c) => (c.formattedValue ?? '').trim())
      .join('|');
    const labelRowSig = labelRow
      .map((c) => (c.formattedValue ?? '').trim())
      .join('|');
    if (labelRowSig && labelRowSig !== firstRowSig) {
      rows.push(labelRow);
    }
  }

  rows.push(...dataRows);
  return rows;
}

/**
 * Fetches a single tab from Google Sheets using a `<script>` JSONP call to `/gviz/tq`.
 * Works with the user's browser Google session cookies (or link-shared sheets) without
 * CORS restrictions, API keys, or OAuth popups.
 */
function fetchSingleGvizTab(
  sheetId: string,
  target: string,
  accountPrefix: string = '',
  timeoutMs: number = 9000
): Promise<RawSheetCell[][]> {
  return new Promise((resolve, reject) => {
    const cbName = `__rotagridGviz_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      if (script.parentNode) script.parentNode.removeChild(script);
      try {
        delete (window as unknown as Record<string, unknown>)[cbName];
      } catch {
        (window as unknown as Record<string, unknown>)[cbName] = undefined;
      }
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          `Timed out loading "${target || 'first tab'}". Make sure you are signed into Google in this browser or use the 1-click .xlsx download.`
        )
      );
    }, timeoutMs);

    (window as unknown as Record<string, unknown>)[cbName] = (
      payload: GvizResponse
    ) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();

      if (!payload || payload.status === 'error') {
        const msg =
          payload?.errors?.[0]?.detailed_message ||
          payload?.errors?.[0]?.message ||
          'Google Sheets returned an error for this tab.';
        reject(new Error(msg));
        return;
      }

      resolve(convertGvizPayloadToRows(payload));
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(
        new Error(
          `Could not reach "${target || 'first tab'}" via browser session.`
        )
      );
    };

    script.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(
        new Error(
          `Browser session could not read "${target || 'first tab'}" directly (Google returned a sign-in page). Try the 1-click All Tabs (.xlsx) export or sign into Google in this browser.`
        )
      );
    };

    let param = '';
    if (target) {
      const gidMatch = target.match(/^gid\s*:\s*(\d+)$/i);
      param = gidMatch
        ? `&gid=${encodeURIComponent(gidMatch[1])}`
        : `&sheet=${encodeURIComponent(target)}`;
    }

    const base = accountPrefix
      ? `https://docs.google.com/spreadsheets/${accountPrefix}/d/${encodeURIComponent(sheetId)}`
      : `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}`;

    script.src = `${base}/gviz/tq?tqx=out:json;responseHandler:${cbName}&headers=0${param}`;
    document.head.appendChild(script);
  });
}

/**
 * Fetches one or more tabs via JSONP. Automatically probes the default browser Google
 * session first, then `/u/1` and `/u/2` in case the authorized Gmail is a secondary
 * browser account (e.g., benford.cambridge@gmail.com alongside another Gmail).
 */
export async function fetchTabsViaGvizJsonp(
  sheetId: string = DEFAULT_SPREADSHEET_ID,
  tabTargets: string[] = []
): Promise<{ tabs: RawSheetGrid[]; accountPrefix: string }> {
  const cleanedTargets = tabTargets
    .map((t) => t.trim())
    .filter(Boolean);
  const targets = cleanedTargets.length > 0 ? cleanedTargets : [''];

  // Probe which browser Google account slot (/d/, /u/1/d/, /u/2/d/) has access on the first target
  const prefixes = ['', 'u/1', 'u/2'];
  let workingPrefix = '';
  let firstRows: RawSheetCell[][] | null = null;
  let lastError: Error | null = null;

  for (const prefix of prefixes) {
    try {
      // Slightly shorter timeout for secondary account probes so failures resolve quickly
      const timeout = prefix === '' ? 7000 : 4500;
      firstRows = await fetchSingleGvizTab(sheetId, targets[0], prefix, timeout);
      workingPrefix = prefix;
      break;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  if (!firstRows) {
    throw (
      lastError ||
      new Error(
        'Could not pull the spreadsheet using your browser session. Try the 1-click .xlsx export below.'
      )
    );
  }

  const tabs: RawSheetGrid[] = [];
  const seenFingerprints = new Map<string, string>();

  const firstTitle = targets[0] || 'First Tab';
  const firstFp = fingerprintGridRows(firstRows);
  if (firstRows.length > 0) seenFingerprints.set(firstFp, firstTitle);
  tabs.push({ title: firstTitle, rows: firstRows });

  // Fetch any additional specified tabs using the working browser account slot
  for (let i = 1; i < targets.length; i++) {
    const target = targets[i];
    try {
      const rows = await fetchSingleGvizTab(sheetId, target, workingPrefix, 8000);
      const fp = fingerprintGridRows(rows);
      if (seenFingerprints.has(fp)) {
        tabs.push({
          title: target,
          rows: [],
          warning: `Matched "${seenFingerprints.get(fp)}" (check exact tab name or gid)`,
        });
      } else {
        if (rows.length > 0) seenFingerprints.set(fp, target);
        tabs.push({ title: target, rows });
      }
    } catch (err) {
      tabs.push({
        title: target,
        rows: [],
        warning: err instanceof Error ? err.message : 'Failed to load tab',
      });
    }
  }

  return { tabs, accountPrefix: workingPrefix };
}

/**
 * Fetches all tabs via a user-deployed Google Apps Script Web App URL.
 * Works on private sheets with zero OAuth setup.
 */
export async function fetchTabsViaAppsScript(
  webAppUrl: string
): Promise<{ title: string; tabs: RawSheetGrid[] }> {
  const res = await fetch(webAppUrl.trim());
  if (!res.ok) {
    throw new Error(`Apps Script returned HTTP ${res.status}.`);
  }
  const data = (await res.json()) as {
    title?: string;
    sheets?: Array<{ name?: string; rows?: unknown[][] }>;
  };

  if (!data || !Array.isArray(data.sheets)) {
    throw new Error(
      'Unexpected response format. Expected { title, sheets: [{ name, rows }] }.'
    );
  }

  const tabs: RawSheetGrid[] = data.sheets.map((s, idx) => ({
    title: s.name || `Page ${idx + 1}`,
    rows: (s.rows ?? []).map((row) =>
      (row ?? []).map((cell): RawSheetCell => ({
        formattedValue: cell === null || cell === undefined ? '' : String(cell),
      }))
    ),
  }));

  return {
    title: data.title || 'Google Sheet Rota',
    tabs,
  };
}

/**
 * Direct Google Sheets `.xlsx` export URL using `/spreadsheets/export?id=...&exportFormat=xlsx`.
 * Avoiding `/spreadsheets/d/{id}/...` prevents Android/iOS browsers from hijacking the link
 * into the native Google Sheets app so the browser directly downloads the `.xlsx` workbook.
 */
export function getXlsxExportUrl(
  sheetId: string = DEFAULT_SPREADSHEET_ID,
  accountIndex?: number
): string {
  const prefix =
    accountIndex !== undefined && accountIndex >= 0 ? `u/${accountIndex}/` : '';
  return `https://docs.google.com/spreadsheets/${prefix}export?id=${encodeURIComponent(
    sheetId
  )}&exportFormat=xlsx`;
}

export const APPS_SCRIPT_SNIPPET = `function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets().map(s => ({
    name: s.getName(),
    rows: s.getDataRange().getDisplayValues()
  }));
  return ContentService
    .createTextOutput(JSON.stringify({ title: ss.getName(), sheets }))
    .setMimeType(ContentService.MimeType.JSON);
}`;
