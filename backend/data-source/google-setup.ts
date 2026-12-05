import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '@/backend/errors';
import { SheetsRepository } from '@/backend/google-sheets/repository';
import { selectSource } from './source';
import { getGoogleCredentialsPath } from '@/backend/google-sheets/client';

import { Mutex } from 'async-mutex';

const connectionLock = new Mutex();

export function connectGoogleSheet(
  body: { spreadsheet?: unknown; credentials?: unknown } | null,
) {
  return connectionLock.runExclusive(() => saveGoogleConnection(body));
}

async function saveGoogleConnection(
  body: { spreadsheet?: unknown; credentials?: unknown } | null,
) {
  let keyPath = '';
  let saved = false;
  let temporary = '';
  try {
    const input =
      typeof body?.spreadsheet === 'string' ? body.spreadsheet.trim() : '';
    const spreadsheetId =
      /\/spreadsheets\/d\/([A-Za-z0-9_-]+)/.exec(input)?.[1] ?? input;
    if (!/^[A-Za-z0-9_-]{10,}$/.test(spreadsheetId))
      throw new AppError(
        'VALIDATION_ERROR',
        'กรุณาระบุลิงก์ Google Sheets ที่ถูกต้อง',
        400,
        false,
      );
    const credentials = body?.credentials;
    let credentialsPath = getGoogleCredentialsPath();
    if (credentials !== undefined) {
      if (typeof credentials !== 'string' || credentials.length > 100_000)
        throw new AppError(
          'VALIDATION_ERROR',
          'ไฟล์ JSON ต้องมีขนาดไม่เกิน 100 KB',
          400,
          false,
        );
      let key: { client_email?: unknown; private_key?: unknown } | null;
      try {
        key = JSON.parse(credentials);
      } catch {
        throw new AppError('VALIDATION_ERROR', 'ไฟล์ JSON ไม่ถูกต้อง', 400, false);
      }
      if (
        !key ||
        typeof key.client_email !== 'string' ||
        typeof key.private_key !== 'string'
      )
        throw new AppError(
          'VALIDATION_ERROR',
          'ไฟล์นี้ไม่ใช่ service account JSON',
          400,
          false,
        );
      keyPath = path.join(
        process.cwd(),
        'data',
        `google-key-${randomUUID()}.json`,
      );
      credentialsPath = keyPath;
    }
    if (!credentialsPath)
      throw new AppError(
        'SHEETS_CONFIG',
        'เลือกไฟล์กุญแจ Google (.json) เพื่อเชื่อมต่อครั้งแรก',
        400,
        false,
      );
    const dir = path.join(process.cwd(), 'data');
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    if (keyPath && typeof credentials === 'string')
      await fs.writeFile(keyPath, credentials, { mode: 0o600, flag: 'wx' });
    const config = { spreadsheetId, sheetName: 'บริษัทฝึกงาน', credentialsPath };
    await new SheetsRepository(config).initialize();
    const configPath = path.join(dir, 'google.json');
    const previous = await fs
      .readFile(configPath)
      .catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
    temporary = `${configPath}.${randomUUID()}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(config), {
      mode: 0o600,
      flag: 'wx',
    });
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
        const oldKey = (
          JSON.parse(previous.toString()) as { credentialsPath?: unknown }
        ).credentialsPath;
        if (
          typeof oldKey === 'string' &&
          oldKey !== credentialsPath &&
          path.dirname(oldKey) === dir &&
          /^google-key-[0-9a-f-]+\.json$/.test(path.basename(oldKey))
        )
          await fs.rm(oldKey, { force: true });
      } catch {
        /* The new connection is already active. */
      }
    }
    return { source: 'google' as const };
  } catch (error) {
    if (temporary) await fs.rm(temporary, { force: true }).catch(() => {});
    if (keyPath && !saved)
      await fs.rm(keyPath, { force: true }).catch(() => {});
    throw error;
  }
}
