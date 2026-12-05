import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { AppError } from '@/backend/errors';
import type { SourceType } from '@/shared/types/company';

export type WorkbookSelection = { excelFile: string } | { excelPath: string };

interface StoredSelection {
  source?: unknown;
  excelFile?: unknown;
  excelPath?: unknown;
}

const selectionFile = () => path.join(process.cwd(), 'data', 'source.json');

export function readSelection(): StoredSelection {
  try {
    return JSON.parse(fs.readFileSync(selectionFile(), 'utf8')) ?? {};
  } catch {
    return {};
  }
}

export function writeSelection(
  source: SourceType,
  workbook?: WorkbookSelection,
) {
  const file = selectionFile();
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const { excelFile, excelPath } = readSelection();
    fs.writeFileSync(
      temporary,
      JSON.stringify({ source, ...(workbook ?? { excelFile, excelPath }) }),
      {
        mode: 0o600,
        flag: 'wx',
      },
    );
    fs.renameSync(temporary, file);
  } catch {
    try {
      fs.rmSync(temporary, { force: true });
    } catch {
      /* Preserve the selection error. */
    }
    throw new AppError('SOURCE_CONFIG', 'ไม่สามารถบันทึกแหล่งข้อมูลที่เลือก', 500, true);
  }
}
