import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getExcelConfig } from '@/backend/excel/config';
import { POST } from '@/app/api/source/google/route';

const mocks = vi.hoisted(() => ({ initialize: vi.fn(), selectSource: vi.fn() }));
vi.mock('@/backend/google-sheets/repository', () => ({
  SheetsRepository: class { initialize = mocks.initialize; },
}));
vi.mock('@/backend/data-source/source', () => ({ selectSource: mocks.selectSource }));

let dir: string;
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
  it('leaves the workbook unconfigured until the user makes a choice', async () => {
    expect(() => getExcelConfig()).toThrow();
    await expect(fs.access(path.join(dir, 'data'))).rejects.toThrow();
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

  it('connects another sheet with the saved Google key and keeps that key available', async () => {
    const first = await POST(request({ spreadsheet: 'abc_123456789', credentials }));
    expect(first.status).toBe(200);
    const configPath = path.join(dir, 'data', 'google.json');
    const original = JSON.parse(await fs.readFile(configPath, 'utf8'));
    const second = await POST(request({ spreadsheet: 'xyz_987654321' }));
    expect(second.status).toBe(200);
    expect(JSON.parse(await fs.readFile(configPath, 'utf8'))).toMatchObject({
      spreadsheetId: 'xyz_987654321',
      credentialsPath: original.credentialsPath,
    });
    expect(await fs.readFile(original.credentialsPath, 'utf8')).toBe(credentials);
  });

  it('rejects requests from another origin without saving credentials', async () => {
    const response = await POST(request({ spreadsheet: 'abc_123456789', credentials }, 'https://example.com'));
    expect(response.status).toBe(403);
    expect(mocks.initialize).not.toHaveBeenCalled();
    await expect(fs.access(path.join(dir, 'data'))).rejects.toThrow();
  });
});
