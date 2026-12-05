import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  allHeaders,
  extensionHeaders,
  fieldColumns,
} from '@/backend/excel/constants';
import { emptyCompanyInput } from '@/shared/companies/mapper';
import { SheetsRepository } from '@/backend/google-sheets/repository';
import type { SheetsApi } from '@/backend/google-sheets/client';

class FakeSheets implements SheetsApi {
  rows: unknown[][] = [[...allHeaders, ...extensionHeaders]];
  writes = 0;
  async read() {
    return structuredClone(this.rows);
  }
  async update(data: { range: string; values: unknown[][] }[]) {
    this.writes++;
    for (const { range, values } of data) {
      const match = /!([A-Z]+)(\d+)$/.exec(range);
      if (!match) throw new Error(`invalid range ${range}`);
      const col =
        Array.from(match[1]).reduce(
          (n, ch) => n * 26 + ch.charCodeAt(0) - 64,
          0,
        ) - 1;
      const row = Number(match[2]) - 4;
      this.rows[row] ??= [];
      this.rows[row][col] = values[0][0];
    }
  }
}
const config = {
  spreadsheetId: 'sheet_id_123456',
  sheetName: 'บริษัทฝึกงาน',
  credentialsPath: '/unused',
};
const input = {
  ...emptyCompanyInput(),
  companyName: 'Example',
  announcementStatus: 'เปิดรับ' as const,
};

describe('Google Sheets repository', () => {
  it('creates, edits, reloads and removes records while preserving other columns', async () => {
    const fake = new FakeSheets();
    const repo = new SheetsRepository(config, fake);
    const initial = await repo.getSnapshot();
    const created = await repo.create(initial.version, {
      ...input,
      appliedAt: '2026-12-01',
      allowanceAmount: '500',
      allowanceUnit: 'วัน',
    });
    const rec = created.records[0];
    expect(rec).toMatchObject({
      companyName: 'Example',
      appliedAt: '2026-12-01',
      allowanceAmount: '500',
    });
    fake.rows[1][42] = 'custom data';
    const refreshed = await repo.getSnapshot({ fresh: true });
    const next = await repo.update(rec.id, refreshed.version, {
      nextAction: 'ติดตาม',
      interviewAt: '2026-12-12',
    });
    expect(next.records[0]).toMatchObject({
      nextAction: 'ติดตาม',
      interviewAt: '2026-12-12',
    });
    const deleted = await repo.delete(rec.id, next.version, 'Example');
    expect(deleted.records).toHaveLength(0);
    expect(fake.rows[1][42]).toBe('custom data');
  });
  it('adds missing extension headers to a legacy sheet when saving', async () => {
    const fake = new FakeSheets();
    fake.rows = [[...allHeaders]];
    const repo = new SheetsRepository(config, fake);
    const before = await repo.getSnapshot();
    const created = await repo.create(before.version, {
      ...input,
      nextAction: 'ส่งเอกสาร',
    });
    expect(created.records[0].nextAction).toBe('ส่งเอกสาร');
    expect(fake.rows[0].slice(25, 25 + extensionHeaders.length)).toEqual([
      ...extensionHeaders,
    ]);
  });

  it('rejects stale versions before writing', async () => {
    const fake = new FakeSheets();
    const repo = new SheetsRepository(config, fake);
    const initial = await repo.getSnapshot();
    const created = await repo.create(initial.version, input);
    fake.rows[1][fieldColumns.personalNotes - 1] = 'external change';
    const writes = fake.writes;
    await expect(
      repo.update(created.records[0].id, created.version, {
        personalNotes: 'my edit',
      }),
    ).rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
    expect(fake.writes).toBe(writes);
  });
  it('rejects rows without stable IDs and foreign extension columns', async () => {
    const fake = new FakeSheets();
    const repo = new SheetsRepository(config, fake);
    fake.rows.push([1, 'Example']);
    await expect(repo.getSnapshot()).rejects.toMatchObject({
      code: 'INVALID_WORKBOOK',
    });
    fake.rows[1][22] = randomUUID();
    fake.rows[1][8] = 'เปิดรับ';
    fake.rows[1][17] = 'C';
    fake.rows[0][25] = 'other data';
    const initial = await repo.getSnapshot();
    await expect(
      repo.update(initial.records[0].id, initial.version, { nextAction: 'x' }),
    ).rejects.toMatchObject({ code: 'INVALID_WORKBOOK' });
    expect(fake.rows[0][25]).toBe('other data');
  });
  it('detects a conflicting overwrite after a write', async () => {
    const fake = new FakeSheets();
    const repo = new SheetsRepository(config, fake);
    const initial = await repo.getSnapshot();
    const created = await repo.create(initial.version, input);
    const update = fake.update.bind(fake);
    fake.update = async (data) => {
      await update(data);
      fake.rows[1][fieldColumns.nextAction - 1] = 'external overwrite';
    };
    await expect(
      repo.update(created.records[0].id, created.version, {
        nextAction: 'my update',
      }),
    ).rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
  });

  it('reads native Google Sheets numeric dates', async () => {
    const fake = new FakeSheets();
    fake.rows.push([1, 'Example']);
    fake.rows[1][22] = randomUUID();
    fake.rows[1][8] = 'เปิดรับ';
    fake.rows[1][17] = 'C';
    fake.rows[1][36] = 46357;
    const repo = new SheetsRepository(config, fake);
    const snapshot = await repo.getSnapshot();
    expect(snapshot.records[0].appliedAt).toBe('2026-12-01');
  });
});
