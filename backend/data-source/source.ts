import fs from 'node:fs';
import { AppError } from '@/backend/errors';
import {
  ExcelRepository,
  getExcelRepository,
} from '@/backend/excel/repository';
import { configuredWorkbookPath, getExcelConfig } from '@/backend/excel/config';
import { selectedWorkbookPath } from '@/backend/excel/managed-file';
import { getSheetsRepository } from '@/backend/google-sheets/repository';

import type { SourceType } from '@/shared/types/company';
import {
  getGoogleServiceEmail,
  getSheetsConfig,
} from '@/backend/google-sheets/client';
import {
  readSelection,
  writeSelection,
  type WorkbookSelection,
} from './selection-store';

export function getSourceType(): SourceType {
  const { source } = readSelection();
  if (source === 'excel' || source === 'google') return source;
  return process.env.TRACKER_DATA_SOURCE === 'google' ? 'google' : 'excel';
}
function hasLocalWorkbook() {
  const file = configuredWorkbookPath();
  return fs.existsSync(/*turbopackIgnore: true*/ file);
}

export async function getSetupOptions() {
  const googleEmail = await getGoogleServiceEmail();
  const source = getSourceType();
  let previousSource: SourceType | undefined;
  if (source === 'google' && hasLocalWorkbook()) previousSource = 'excel';
  if (source === 'excel' && googleEmail) {
    try {
      getSheetsConfig();
      previousSource = 'google';
    } catch {
      // Credentials can be available before a sheet is connected.
    }
  }
  return { googleEmail, previousSource };
}

export function hasSelectedSource() {
  const source = readSelection().source;
  return (
    source === 'excel' ||
    source === 'google' ||
    process.env.TRACKER_DATA_SOURCE === 'google' ||
    hasLocalWorkbook()
  );
}
export function getActiveRepository() {
  return getSourceType() === 'google'
    ? getSheetsRepository()
    : getExcelRepository();
}
export async function selectSource(
  source: SourceType,
  workbook?: WorkbookSelection,
) {
  const filePath = workbook && selectedWorkbookPath(workbook);
  if (workbook && (source !== 'excel' || !filePath))
    throw new AppError('SOURCE_CONFIG', 'ชื่อไฟล์ไม่ถูกต้อง', 400, false);
  const target = filePath
    ? new ExcelRepository(getExcelConfig(filePath))
    : source === 'google'
      ? getSheetsRepository()
      : getExcelRepository();
  try {
    await target.initialize();
  } finally {
    if (workbook && target instanceof ExcelRepository) await target.close();
  }
  writeSelection(source, workbook);
}
