import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/excel/new/route';
import { getExcelConfig } from '@/lib/excel/config';
import { getExcelRepository } from '@/lib/excel/repository';
import { loadWorkbookState } from '@/lib/excel/reader';

const originalDir = process.cwd();
let dir = '';
afterEach(async () => {
  if (dir) await getExcelRepository().close();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  if (dir) await fs.rm(dir, { recursive: true, force: true });
});

it('creates and selects an empty workbook while preserving the old one', async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-new-excel-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.stubEnv('EXCEL_FILE_PATH', '');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000');
  await fs.mkdir(path.join(dir, 'templates'));
  await fs.copyFile(path.join(originalDir, 'templates', 'tech-internship-tracker-template.xlsx'), path.join(dir, 'templates', 'tech-internship-tracker-template.xlsx'));
  const oldFile = getExcelConfig().filePath;
  const original = await fs.readFile(oldFile);
  const sample = (await loadWorkbookState(oldFile)).records[0];
  const response = await POST(new Request('http://127.0.0.1:3000/api/excel/new', {
    method: 'POST',
    headers: { origin: 'http://127.0.0.1:3000', 'content-type': 'application/json', 'x-requested-with': 'tech-intern-tracker' },
    body: '{}',
  }));
  expect(response.status).toBe(200);
  const selectedFile = getExcelConfig().filePath;
  expect(selectedFile).not.toBe(oldFile);
  expect((await loadWorkbookState(selectedFile)).records).toHaveLength(0);
  const repository = getExcelRepository();
  const empty = await repository.getSnapshot();
  expect(empty.records).toHaveLength(0);
  const { id: _id, order: _order, ...input } = sample;
  const updated = await repository.create(empty.version, { ...input, companyName: 'บริษัทใหม่' });
  expect(updated.records.map((record) => record.companyName)).toEqual(['บริษัทใหม่']);
  expect(await fs.readFile(oldFile)).toEqual(original);
});
