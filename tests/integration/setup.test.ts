import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getExcelConfig } from '@/lib/excel/config';
import { POST } from '@/app/api/source/google/route';

const mocks = vi.hoisted(() => ({ initialize: vi.fn(), selectSource: vi.fn() }));
vi.mock('@/lib/sheets/repository', () => ({
  SheetsRepository: class { initialize = mocks.initialize; },
}));
vi.mock('@/lib/sheets/source', () => ({ selectSource: mocks.selectSource }));

let dir: string;
const originalDir = process.cwd();
const credentials = JSON.stringify({ client_email: 'service@example.test', private_key: 'private' });
function request(body: unknown, origin = 'http://127.0.0.1:3000') {
  return new Request('http://127.0.0.1:3000/api/source/google', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', 'x-requested-with': 'tech-intern-tracker' },
    body: JSON.stringify(body),
  });
}
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-setup-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.stubEnv('EXCEL_FILE_PATH', '');
  vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000');
  mocks.initialize.mockReset().mockResolvedValue({});
  mocks.selectSource.mockReset().mockResolvedValue(undefined);
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('first-time setup', () => {
  it('creates a workbook once and preserves existing data on later reads', async () => {
    await fs.mkdir(path.join(dir, 'templates'));
    await fs.copyFile(path.join(originalDir, 'templates', 'tech-internship-tracker-template.xlsx'), path.join(dir, 'templates', 'tech-internship-tracker-template.xlsx'));
    const config = getExcelConfig();
    expect(await fs.readFile(config.filePath)).toEqual(await fs.readFile(path.join(dir, 'templates', 'tech-internship-tracker-template.xlsx')));
    await fs.writeFile(config.filePath, 'existing data');
    expect(getExcelConfig().filePath).toBe(config.filePath);
    expect(await fs.readFile(config.filePath, 'utf8')).toBe('existing data');
  });

  it('validates the sheet before saving its settings and selecting it', async () => {
    const response = await POST(request({ spreadsheet: 'https://docs.google.com/spreadsheets/d/abc_123456789/edit', credentials }));
    expect(response.status).toBe(200);
    const config = JSON.parse(await fs.readFile(path.join(dir, 'data', 'google.json'), 'utf8'));
    expect(config.spreadsheetId).toBe('abc_123456789');
    expect(await fs.readFile(config.credentialsPath, 'utf8')).toBe(credentials);
    expect(mocks.initialize).toHaveBeenCalledOnce();
    expect(mocks.selectSource).toHaveBeenCalledWith('google');
  });

  it('keeps the previous settings when validation or switching fails', async () => {
    await fs.mkdir(path.join(dir, 'data'));
    const previous = JSON.stringify({ spreadsheetId: 'previous-sheet' });
    await fs.writeFile(path.join(dir, 'data', 'google.json'), previous);
    mocks.selectSource.mockRejectedValue(new Error('switch failed'));
    const response = await POST(request({ spreadsheet: 'abc_123456789', credentials }));
    expect(response.status).toBe(500);
    expect(await fs.readFile(path.join(dir, 'data', 'google.json'), 'utf8')).toBe(previous);
    expect(await fs.readdir(path.join(dir, 'data'))).toEqual(['google.json']);
  });

  it('rejects requests from another origin without saving credentials', async () => {
    const response = await POST(request({ spreadsheet: 'abc_123456789', credentials }, 'https://example.com'));
    expect(response.status).toBe(403);
    expect(mocks.initialize).not.toHaveBeenCalled();
    await expect(fs.access(path.join(dir, 'data'))).rejects.toThrow();
  });
});
