import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { POST, PUT } from '@/app/api/excel/new/route';
import { getExcelConfig } from '@/backend/excel/config';
import { chooseWorkbookFolder } from '@/backend/excel/choose-folder';
import { getExcelRepository } from '@/backend/excel/repository';
import { loadWorkbookState } from '@/backend/excel/reader';
import {
  hasSelectedSource,
  getSourceType,
  selectSource,
} from '@/backend/data-source/source';

vi.mock('@/backend/excel/choose-folder', () => ({ chooseWorkbookFolder: vi.fn() }));

const originalDir = process.cwd();
let dir = '';
afterEach(async () => {
  if (dir && hasSelectedSource()) await getExcelRepository().close();
  vi.restoreAllMocks();
  vi.mocked(chooseWorkbookFolder).mockReset();
  vi.unstubAllEnvs();
  if (dir) await fs.rm(dir, { recursive: true, force: true });
});

it('uses the chosen folder and preserves files when the chooser is cancelled or the name already exists', async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-excel-location-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.stubEnv('EXCEL_FILE_PATH', '');
  vi.stubEnv('TRACKER_DATA_SOURCE', '');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000');
  await fs.symlink(
    path.join(originalDir, 'templates'),
    path.join(dir, 'templates'),
    'junction',
  );
  const folder = path.join(dir, 'เอกสาร');
  await fs.mkdir(folder);
  const picker = vi.mocked(chooseWorkbookFolder);
  const create = () =>
    POST(
      new Request('http://127.0.0.1:3000/api/excel/new', {
        method: 'POST',
        headers: {
          origin: 'http://127.0.0.1:3000',
          'content-type': 'application/json',
          'x-requested-with': 'tech-intern-tracker',
        },
        body: JSON.stringify({ name: 'รายการฝึกงาน', chooseFolder: true }),
      }),
    );

  picker.mockResolvedValueOnce(null);
  expect((await create()).status).toBe(204);
  expect(hasSelectedSource()).toBe(false);
  expect(await fs.readdir(folder)).toEqual([]);

  picker.mockResolvedValue(folder);
  expect((await create()).status).toBe(200);
  const file = path.join(folder, 'รายการฝึกงาน.xlsx');
  expect(getExcelConfig().filePath).toBe(file);
  expect((await loadWorkbookState(file)).records).toHaveLength(0);
  expect((await getExcelRepository().getSnapshot()).sourceFileName).toBe(
    path.basename(file),
  );
  const original = await fs.readFile(file);

  expect((await create()).status).toBe(409);
  expect(getExcelConfig().filePath).toBe(file);
  expect(await fs.readFile(file)).toEqual(original);
  await selectSource('excel');
  expect(getExcelConfig().filePath).toBe(file);
});

it('creates and selects an empty workbook while preserving the old one', async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-new-excel-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.stubEnv('EXCEL_FILE_PATH', '');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000');
  await fs.mkdir(path.join(dir, 'templates'));
  const template = path.join(
    originalDir,
    'templates',
    'tech-internship-tracker-template.xlsx',
  );
  await fs.copyFile(
    template,
    path.join(dir, 'templates', 'tech-internship-tracker-template.xlsx'),
  );
  expect(hasSelectedSource()).toBe(false);
  await fs.mkdir(path.join(dir, 'data'));
  const oldFile = path.join(dir, 'data', 'internships.xlsx');
  await fs.copyFile(template, oldFile);
  expect(hasSelectedSource()).toBe(true);
  const original = await fs.readFile(oldFile);
  const sample = (await loadWorkbookState(oldFile)).records[0];
  const response = await POST(
    new Request('http://127.0.0.1:3000/api/excel/new', {
      method: 'POST',
      headers: {
        origin: 'http://127.0.0.1:3000',
        'content-type': 'application/json',
        'x-requested-with': 'tech-intern-tracker',
      },
      body: JSON.stringify({ name: 'ฝึกงาน ปี 2570' }),
    }),
  );
  expect(response.status).toBe(200);
  const selectedFile = getExcelConfig().filePath;
  expect(path.basename(selectedFile)).toBe('ฝึกงาน ปี 2570.xlsx');
  expect(selectedFile).not.toBe(oldFile);
  expect((await loadWorkbookState(selectedFile)).records).toHaveLength(0);
  const repository = getExcelRepository();
  const empty = await repository.getSnapshot();
  expect(empty.records).toHaveLength(0);
  const { id: _id, order: _order, ...input } = sample;
  const updated = await repository.create(empty.version, {
    ...input,
    companyName: 'บริษัทใหม่',
  });
  expect(updated.records.map((record) => record.companyName)).toEqual([
    'บริษัทใหม่',
  ]);
  expect(await fs.readFile(oldFile)).toEqual(original);
});

it('uploads a tracker workbook as a copy and preserves it when a later upload is invalid', async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-upload-excel-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.stubEnv('EXCEL_FILE_PATH', '');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000');
  vi.stubEnv('TRACKER_DATA_SOURCE', '');
  const template = await fs.readFile(
    path.join(
      originalDir,
      'templates',
      'tech-internship-tracker-template.xlsx',
    ),
  );
  function upload(bytes: BlobPart) {
    const body = new FormData();
    body.append('workbook', new File([bytes], 'รายการเดิม.xlsx'));
    return PUT(
      new Request('http://127.0.0.1:3000/api/excel/new', {
        method: 'PUT',
        headers: {
          origin: 'http://127.0.0.1:3000',
          'x-requested-with': 'tech-intern-tracker',
        },
        body,
      }),
    );
  }
  expect((await upload(new Uint8Array(template))).status).toBe(200);
  const selected = getExcelConfig().filePath;
  expect(path.basename(selected)).toBe('รายการเดิม.xlsx');
  expect(getSourceType()).toBe('excel');
  expect(
    (await getExcelRepository().getSnapshot()).records.length,
  ).toBeGreaterThan(0);
  expect((await upload('not a workbook')).status).toBe(400);
  expect(getExcelConfig().filePath).toBe(selected);
  expect(await fs.readdir(path.dirname(path.dirname(selected)))).toHaveLength(
    1,
  );
});
