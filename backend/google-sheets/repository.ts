import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import ExcelJS from 'exceljs';
import { Mutex } from 'async-mutex';
import { AppError } from '@/backend/errors';
import { normalizeCompanyName, joinTags } from '@/shared/companies/normalize';
import { companyRecordSchema } from '@/shared/companies/schema';
import { eventBus } from '@/backend/events/workbook-event-bus';
import {
  allHeaders,
  extensionHeaders,
  fieldColumns,
  MAIN_SHEET,
  SUMMARY_SHEET,
  SOURCES_SHEET,
  dateFields,
} from '@/backend/excel/constants';
import { normalizeHeader } from '@/backend/excel/headers';
import { loadWorkbookState } from '@/backend/excel/reader';
import { hashWorkbook } from '@/backend/excel/snapshot';
import type {
  CompanyInput,
  CompanyRecord,
  WorkbookSnapshot,
} from '@/shared/types/company';
import {
  GoogleSheetsClient,
  getSheetsConfig,
  type SheetsApi,
  type SheetsConfig,
} from './client';

const mutex = new Mutex();
const validUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const column = (n: number) => {
  let s = '';
  while (n) {
    n--;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
};
const serialDate = (n: number) =>
  new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000 + 12 * 3600000);
const dateColumns: Set<number> = new Set(
  [...dateFields].map(
    (field) => fieldColumns[field as keyof typeof fieldColumns],
  ),
);
const rangeName = (sheet: string) => `'${sheet.replaceAll("'", "''")}'`;
const encode = (
  field: keyof CompanyRecord,
  value: CompanyRecord[keyof CompanyRecord],
): string | number => {
  if (value === null) return '';
  if (Array.isArray(value)) return joinTags(value);
  if (typeof value === 'string' || typeof value === 'number') return value;
  return '';
};
interface State {
  snapshot: WorkbookSnapshot;
  rows: unknown[][];
  rowById: Map<string, number>;
}

export class SheetsRepository {
  constructor(
    private config: SheetsConfig,
    private api: SheetsApi = new GoogleSheetsClient(config),
  ) {}
  async initialize() {
    return (await this.read()).snapshot;
  }
  private async read(): Promise<State> {
    const rows = await this.api.read();
    const headers = rows[0] ?? [];
    allHeaders.forEach((header, i) => {
      if (normalizeHeader(headers[i]) !== normalizeHeader(header))
        throw new AppError(
          'INVALID_WORKBOOK',
          `หัวตาราง Google Sheets แถว 4 คอลัมน์ ${i + 1} ไม่ตรงกับ template`,
          400,
          false,
        );
    });
    const seenIds = new Set<string>();
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i] ?? [];
      if (
        (row[1] || row[22]) &&
        (!row[1] || typeof row[22] !== 'string' || !validUuid.test(row[22]))
      )
        throw new AppError(
          'INVALID_WORKBOOK',
          `แถว ${i + 4} ต้องมีชื่อบริษัทและ _record_id ที่ถูกต้อง โปรดใช้ workbook ที่ดาวน์โหลดจากแอปเป็นต้นแบบ`,
          400,
          false,
        );
      if (typeof row[22] === 'string') {
        if (seenIds.has(row[22].toLowerCase()))
          throw new AppError(
            'INVALID_WORKBOOK',
            'พบ _record_id ซ้ำใน Google Sheets',
            400,
            false,
          );
        seenIds.add(row[22].toLowerCase());
      }
    }
    const version = hashWorkbook(
      Buffer.from(
        JSON.stringify([
          this.config.spreadsheetId,
          this.config.sheetName,
          rows,
        ]),
      ),
    );
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-sheets-'));
    try {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet(MAIN_SHEET);
      wb.addWorksheet(SUMMARY_SHEET);
      wb.addWorksheet(SOURCES_SHEET);
      ws.getColumn(23).hidden = true;
      rows.forEach((row, index) =>
        row.forEach((value, col) => {
          if (value === null || value === undefined || value === '') return;
          ws.getCell(index + 4, col + 1).value = (
            index > 0 && dateColumns.has(col + 1) && typeof value === 'number'
              ? serialDate(value)
              : value
          ) as ExcelJS.CellValue;
        }),
      );
      const file = path.join(dir, 'sheet.xlsx');
      await wb.xlsx.writeFile(file);
      const parsed = await loadWorkbookState(file);
      const snapshot: WorkbookSnapshot = {
        records: parsed.records,
        version,
        lastModifiedAt: new Date().toISOString(),
        total: parsed.records.length,
        sourceFileName: this.config.sheetName,
        syncStatus: 'synced',
        lastBackupAt: null,
        sourceType: 'google',
        sourceUrl: `https://docs.google.com/spreadsheets/d/${this.config.spreadsheetId}/edit`,
      };
      return { snapshot, rows, rowById: parsed.rowById };
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }
  async getSnapshot(_options: { fresh?: boolean } = {}) {
    return (await this.read()).snapshot;
  }
  private extensionUpdates(rows: unknown[][]) {
    const header = rows[0] ?? [];
    const updates: { range: string; values: unknown[][] }[] = [];
    extensionHeaders.forEach((expected, i) => {
      const index = i + 25;
      if (normalizeHeader(header[index]) === normalizeHeader(expected)) return;
      if (
        rows.some(
          (row) =>
            row[index] !== null &&
            row[index] !== undefined &&
            row[index] !== '',
        )
      )
        throw new AppError(
          'INVALID_WORKBOOK',
          `คอลัมน์ ${column(index + 1)} มีข้อมูลอื่น กรุณาย้ายข้อมูลก่อนเพิ่มช่องของแอป`,
          400,
          false,
        );
      updates.push({
        range: `${rangeName(this.config.sheetName)}!${column(index + 1)}4`,
        values: [[expected]],
      });
    });
    return updates;
  }
  private updatesFor(
    row: number,
    fields: (keyof CompanyRecord)[],
    record: CompanyRecord,
  ) {
    return fields.map((field) => ({
      range: `${rangeName(this.config.sheetName)}!${column(fieldColumns[field])}${row}`,
      values: [[encode(field, record[field])]],
    }));
  }
  private async mutate(
    baseVersion: string,
    action: (state: State) => {
      changes: { range: string; values: unknown[][] }[];
      verify: (records: CompanyRecord[]) => boolean;
    },
  ) {
    return mutex.runExclusive(async () => {
      const state = await this.read();
      if (state.snapshot.version !== baseVersion)
        throw new AppError(
          'VERSION_CONFLICT',
          'Google Sheets เปลี่ยนหลังจากที่หน้านี้โหลด กรุณาตรวจข้อมูลล่าสุด',
          409,
          true,
        );
      const { changes, verify } = action(state);
      await this.api.update([...this.extensionUpdates(state.rows), ...changes]);
      const result = (await this.read()).snapshot;
      if (!verify(result.records))
        throw new AppError(
          'VERSION_CONFLICT',
          'ข้อมูลในชีตเปลี่ยนระหว่างบันทึก กรุณาซิงก์และตรวจข้อมูลล่าสุด',
          409,
          true,
        );
      eventBus.emit({
        type: 'workbook.changed',
        version: result.version,
        at: result.lastModifiedAt,
        source: 'app',
      });
      return result;
    });
  }
  async create(baseVersion: string, input: CompanyInput) {
    return this.mutate(baseVersion, (state) => {
      if (
        state.snapshot.records.some(
          (r) =>
            normalizeCompanyName(r.companyName) ===
            normalizeCompanyName(input.companyName),
        )
      )
        throw new AppError('DUPLICATE_COMPANY', 'มีบริษัทชื่อนี้อยู่แล้ว', 409, false);
      const record = companyRecordSchema.parse({
        ...input,
        id: randomUUID(),
        order:
          Math.max(0, ...state.snapshot.records.map((record) => record.order)) +
          1,
      });
      const row = Math.max(5, state.rows.length + 4);
      return {
        changes: this.updatesFor(
          row,
          Object.keys(fieldColumns) as (keyof CompanyRecord)[],
          record,
        ),
        verify: (records) => records.some((r) => r.id === record.id),
      };
    });
  }
  async update(
    id: string,
    baseVersion: string,
    changes: Partial<CompanyInput>,
  ) {
    return this.mutate(baseVersion, (state) => {
      const current = state.snapshot.records.find((r) => r.id === id);
      const row = state.rowById.get(id);
      if (!current || !row)
        throw new AppError('RECORD_NOT_FOUND', 'ไม่พบรายการบริษัทนี้', 404, false);
      const next = companyRecordSchema.parse({ ...current, ...changes });
      if (
        state.snapshot.records.some(
          (r) =>
            r.id !== id &&
            normalizeCompanyName(r.companyName) ===
              normalizeCompanyName(next.companyName),
        )
      )
        throw new AppError('DUPLICATE_COMPANY', 'มีบริษัทชื่อนี้อยู่แล้ว', 409, false);
      const fields = (Object.keys(changes) as (keyof CompanyInput)[]).filter(
        (f) => JSON.stringify(next[f]) !== JSON.stringify(current[f]),
      );
      return {
        changes: this.updatesFor(row, fields, next),
        verify: (records) => {
          const saved = records.find((r) => r.id === id);
          return Boolean(
            saved &&
            fields.every(
              (f) => JSON.stringify(saved[f]) === JSON.stringify(next[f]),
            ),
          );
        },
      };
    });
  }
  async delete(id: string, baseVersion: string, confirmationName: string) {
    return this.mutate(baseVersion, (state) => {
      const current = state.snapshot.records.find((r) => r.id === id);
      const row = state.rowById.get(id);
      if (!current || !row)
        throw new AppError('RECORD_NOT_FOUND', 'ไม่พบรายการบริษัทนี้', 404, false);
      if (current.companyName !== confirmationName)
        throw new AppError(
          'VALIDATION_ERROR',
          'ชื่อยืนยันไม่ตรงกับชื่อบริษัท',
          422,
          false,
        );
      const fields = Object.keys(fieldColumns) as (keyof CompanyRecord)[];
      return {
        changes: fields.map((field) => ({
          range: `${rangeName(this.config.sheetName)}!${column(fieldColumns[field])}${row}`,
          values: [['']],
        })),
        verify: (records) => !records.some((r) => r.id === id),
      };
    });
  }
}
let singleton: SheetsRepository | undefined;
let singletonConfig = '';
export function getSheetsRepository() {
  const config = getSheetsConfig();
  const key = JSON.stringify(config);
  if (!singleton || key !== singletonConfig) {
    singleton = new SheetsRepository(config);
    singletonConfig = key;
  }
  return singleton;
}
