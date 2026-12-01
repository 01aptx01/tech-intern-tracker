import fs from 'node:fs';
import path from 'node:path';
import { AppError } from '@/lib/api/errors';
import { getExcelRepository } from '@/lib/excel/repository';
import { getSheetsRepository } from './repository';

export type SourceType = 'excel' | 'google';
const sourceFile = () => path.join(process.cwd(), 'data', 'source.json');
export function getSourceType(): SourceType {
  try {
    const parsed = JSON.parse(fs.readFileSync(sourceFile(), 'utf8')) as {
      source?: unknown;
    };
    if (parsed.source === 'excel' || parsed.source === 'google')
      return parsed.source;
  } catch {
    /* Default to the environment setting when no selection is stored. */
  }
  return process.env.TRACKER_DATA_SOURCE === 'google' ? 'google' : 'excel';
}
export function getActiveRepository() {
  return getSourceType() === 'google'
    ? getSheetsRepository()
    : getExcelRepository();
}
export async function selectSource(source: SourceType) {
  const target =
    source === 'google' ? getSheetsRepository() : getExcelRepository();
  await target.initialize();
  const file = sourceFile();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify({ source }), { mode: 0o600 });
    fs.renameSync(temporary, file);
  } catch {
    try {
      fs.unlinkSync(temporary);
    } catch {
      /* ignored */
    }
    throw new AppError('SOURCE_CONFIG', 'ไม่สามารถบันทึกแหล่งข้อมูลที่เลือก', 500, true);
  }
}
