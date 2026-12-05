import fs from 'node:fs';
import path from 'node:path';
import { AppError } from '@/lib/api/errors';
import { ExcelRepository, getExcelRepository } from '@/lib/excel/repository';
import { getExcelConfig } from '@/lib/excel/config';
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
export async function selectSource(source: SourceType, excelFile?: string) {
  if (excelFile && (source !== 'excel' || !/^internships-[0-9a-f-]+\.xlsx$/.test(excelFile)))
    throw new AppError('SOURCE_CONFIG', 'ชื่อไฟล์ไม่ถูกต้อง', 400, false);
  const target =
    excelFile ? new ExcelRepository({ ...getExcelConfig(), filePath: path.join(process.cwd(), 'data', excelFile) }) :
    source === 'google' ? getSheetsRepository() : getExcelRepository();
  try { await target.initialize(); } finally { if (excelFile && target instanceof ExcelRepository) await target.close(); }
  const file = sourceFile();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  try {
    let previous: { excelFile?: unknown } = {};
    try { previous = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* First selection. */ }
    const selected = excelFile ?? (typeof previous.excelFile === 'string' ? previous.excelFile : undefined);
    fs.writeFileSync(temporary, JSON.stringify({ source, ...(selected ? { excelFile: selected } : {}) }), { mode: 0o600 });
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
