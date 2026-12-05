import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isValidMutationRequest } from '@/lib/api/origin-guard';
import { fail } from '@/lib/api/response';
import { AppError } from '@/lib/api/errors';
import { SheetsRepository } from '@/lib/sheets/repository';
import { selectSource } from '@/lib/sheets/source';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let keyPath = '';
  let saved = false;
  let temporary = '';
  try {
    if (!isValidMutationRequest(request)) throw new AppError('INVALID_ORIGIN', 'คำขอนี้ไม่ได้มาจากแอปในเครื่อง', 403, false);
    const body = await request.json() as { spreadsheet?: unknown; credentials?: unknown };
    const input = typeof body.spreadsheet === 'string' ? body.spreadsheet.trim() : '';
    const spreadsheetId = /\/spreadsheets\/d\/([A-Za-z0-9_-]+)/.exec(input)?.[1] ?? input;
    if (!/^[A-Za-z0-9_-]{10,}$/.test(spreadsheetId) || typeof body.credentials !== 'string' || body.credentials.length > 100_000)
      throw new AppError('VALIDATION_ERROR', 'กรุณาระบุลิงก์ชีตและไฟล์ service account JSON', 400, false);
    let key: { client_email?: unknown; private_key?: unknown };
    try { key = JSON.parse(body.credentials); } catch { throw new AppError('VALIDATION_ERROR', 'ไฟล์ JSON ไม่ถูกต้อง', 400, false); }
    if (!key || typeof key.client_email !== 'string' || typeof key.private_key !== 'string')
      throw new AppError('VALIDATION_ERROR', 'ไฟล์นี้ไม่ใช่ service account JSON', 400, false);
    const dir = path.join(process.cwd(), 'data');
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    keyPath = path.join(dir, `google-key-${randomUUID()}.json`);
    await fs.writeFile(keyPath, body.credentials, { mode: 0o600, flag: 'wx' });
    const config = { spreadsheetId, sheetName: 'บริษัทฝึกงาน', credentialsPath: keyPath };
    await new SheetsRepository(config).initialize();
    const configPath = path.join(dir, 'google.json');
    const previous = await fs.readFile(configPath).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    temporary = `${configPath}.${randomUUID()}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(config), { mode: 0o600, flag: 'wx' });
    await fs.rename(temporary, configPath);
    try {
      await selectSource('google');
    } catch (error) {
      if (previous) await fs.writeFile(configPath, previous, { mode: 0o600 });
      else await fs.rm(configPath, { force: true });
      throw error;
    }
    saved = true;
    if (previous) {
      try {
        const oldKey = (JSON.parse(previous.toString()) as { credentialsPath?: unknown }).credentialsPath;
        if (typeof oldKey === 'string' && path.dirname(oldKey) === dir && /^google-key-[0-9a-f-]+\.json$/.test(path.basename(oldKey)))
          await fs.rm(oldKey, { force: true });
      } catch { /* The new connection is already active. */ }
    }
    return NextResponse.json({ source: 'google' });
  } catch (error) {
    if (temporary) await fs.rm(temporary, { force: true }).catch(() => {});
    if (keyPath && !saved) await fs.rm(keyPath, { force: true }).catch(() => {});
    return fail(error);
  }
}
