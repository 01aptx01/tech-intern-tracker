import { createSign } from 'node:crypto';
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { AppError } from '@/backend/errors';

export interface SheetsConfig {
  spreadsheetId: string;
  sheetName: string;
  credentialsPath: string;
}
function savedGoogleConfig(): Partial<SheetsConfig> {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'google.json'), 'utf8')) ?? {};
  } catch {
    return {};
  }
}

export function getGoogleCredentialsPath() {
  return savedGoogleConfig().credentialsPath || process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE?.trim() || '';
}

export async function getGoogleServiceEmail() {
  const credentialsPath = getGoogleCredentialsPath();
  if (!credentialsPath) return undefined;
  try {
    const key = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ credentialsPath, 'utf8')) as {
      client_email?: unknown;
      private_key?: unknown;
    } | null;
    return typeof key?.client_email === 'string' && typeof key.private_key === 'string'
      ? key.client_email
      : undefined;
  } catch {
    return undefined;
  }
}

export function getSheetsConfig(): SheetsConfig {
  const saved = savedGoogleConfig();
  const spreadsheetId = saved.spreadsheetId || process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim() || '';
  const credentialsPath =
    saved.credentialsPath || process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE?.trim() || '';
  if (
    !/^[A-Za-z0-9_-]{10,}$/.test(spreadsheetId) ||
    !credentialsPath ||
    !path.isAbsolute(credentialsPath)
  )
    throw new AppError(
      'SHEETS_CONFIG',
      'เปิดหน้าเลือกแหล่งข้อมูลเพื่อเชื่อมต่อ Google Sheets',
      400,
      false,
    );
  return {
    spreadsheetId,
    sheetName: saved.sheetName || process.env.GOOGLE_SHEETS_TAB_NAME?.trim() || 'บริษัทฝึกงาน',
    credentialsPath,
  };
}

export interface SheetsApi {
  read(): Promise<unknown[][]>;
  update(data: { range: string; values: unknown[][] }[]): Promise<void>;
}
export class GoogleSheetsClient implements SheetsApi {
  private token: { value: string; expires: number } | null = null;
  private grid: { sheetId: number; columns: number; rows: number } | null =
    null;
  constructor(private config: SheetsConfig) {}
  private async accessToken(): Promise<string> {
    if (this.token && Date.now() < this.token.expires - 60_000)
      return this.token.value;
    let key: { client_email?: string; private_key?: string };
    try {
      key = JSON.parse(
        await fs.readFile(this.config.credentialsPath, 'utf8'),
      ) as typeof key;
    } catch {
      throw new AppError(
        'SHEETS_CONFIG',
        'อ่านไฟล์ service account ไม่สำเร็จ',
        400,
        false,
      );
    }
    if (!key.client_email || !key.private_key)
      throw new AppError(
        'SHEETS_CONFIG',
        'ไฟล์ service account ไม่ถูกต้อง',
        400,
        false,
      );
    const now = Math.floor(Date.now() / 1000);
    const encode = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
    let assertion: string;
    try {
      assertion = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`;
    } catch {
      throw new AppError(
        'SHEETS_CONFIG',
        'กุญแจ service account ไม่ถูกต้อง',
        400,
        false,
      );
    }
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok)
      throw new AppError(
        'SHEETS_AUTH',
        'เชื่อมต่อ Google ไม่สำเร็จ ตรวจสอบ service account และสิทธิ์ชีต',
        502,
        true,
      );
    const result = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!result.access_token)
      throw new AppError('SHEETS_AUTH', 'Google ไม่ส่ง access token', 502, true);
    this.token = {
      value: result.access_token,
      expires: Date.now() + (result.expires_in ?? 3600) * 1000,
    };
    return result.access_token;
  }
  private async request(path: string, body?: unknown): Promise<unknown> {
    const token = await this.accessToken();
    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(this.config.spreadsheetId)}${path}`,
      {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!response.ok)
      throw new AppError(
        'SHEETS_REQUEST',
        `อ่านหรือเขียน Google Sheets ไม่สำเร็จ (HTTP ${response.status}) ตรวจสิทธิ์ชีตและการเปิด Sheets API`,
        502,
        true,
      );
    return response.json();
  }
  private async getGrid() {
    const metadata = (await this.request(
      '?fields=sheets(properties(sheetId,title,gridProperties(rowCount,columnCount)))',
    )) as {
      sheets?: {
        properties?: {
          sheetId?: number;
          title?: string;
          gridProperties?: { rowCount?: number; columnCount?: number };
        };
      }[];
    };
    const properties = metadata.sheets?.find(
      (sheet) => sheet.properties?.title === this.config.sheetName,
    )?.properties;
    if (
      properties?.sheetId === undefined ||
      !properties.gridProperties?.columnCount ||
      !properties.gridProperties.rowCount
    )
      throw new AppError(
        'SHEETS_CONFIG',
        `ไม่พบแท็บ Google Sheets ชื่อ ${this.config.sheetName}`,
        400,
        false,
      );
    this.grid = {
      sheetId: properties.sheetId,
      columns: properties.gridProperties.columnCount,
      rows: properties.gridProperties.rowCount,
    };
    return this.grid;
  }
  private get quotedSheet() {
    return `'${this.config.sheetName.replaceAll("'", "''")}'`;
  }
  async read() {
    const grid = await this.getGrid();
    const count = Math.min(grid.columns, 42);
    const column = (n: number) => {
      let result = '';
      while (n) {
        n--;
        result = String.fromCharCode(65 + (n % 26)) + result;
        n = Math.floor(n / 26);
      }
      return result;
    };
    const range = `${this.quotedSheet}!A4:${column(count)}`;
    const result = (await this.request(
      `/values/${encodeURIComponent(range)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`,
    )) as { values?: unknown[][] };
    return result.values ?? [];
  }
  async update(data: { range: string; values: unknown[][] }[]) {
    const grid = this.grid ?? (await this.getGrid());
    const maxRow = Math.max(
      4,
      ...data.map((item) => Number(/(\d+)$/.exec(item.range)?.[1] ?? 4)),
    );
    const requests = [];
    if (grid.columns < 42)
      requests.push({
        appendDimension: {
          sheetId: grid.sheetId,
          dimension: 'COLUMNS',
          length: 42 - grid.columns,
        },
      });
    if (grid.rows < maxRow)
      requests.push({
        appendDimension: {
          sheetId: grid.sheetId,
          dimension: 'ROWS',
          length: maxRow - grid.rows,
        },
      });
    if (requests.length) await this.request(':batchUpdate', { requests });
    if (data.length)
      await this.request('/values:batchUpdate', {
        valueInputOption: 'RAW',
        data,
      });
  }
}
