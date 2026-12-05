import path from 'node:path';
import fs from 'node:fs';
import { AppError } from '@/backend/errors';
import { readSelection } from '@/backend/data-source/selection-store';
import { selectedWorkbookPath } from './managed-file';

export interface ExcelConfig {
  filePath: string;
  backupDir: string;
}

export function configuredWorkbookPath() {
  return (
    selectedWorkbookPath(readSelection()) ||
    process.env.EXCEL_FILE_PATH?.trim() ||
    path.join(process.cwd(), 'data', 'internships.xlsx')
  );
}

export function getExcelConfig(fileOverride?: string): ExcelConfig {
  const filePath = fileOverride || configuredWorkbookPath();
  if (!path.isAbsolute(filePath))
    throw new AppError(
      'INVALID_WORKBOOK',
      'EXCEL_FILE_PATH ต้องเป็น absolute path',
      500,
      false,
    );
  if (path.extname(filePath).toLowerCase() !== '.xlsx')
    throw new AppError(
      'INVALID_WORKBOOK',
      'EXCEL_FILE_PATH ต้องชี้ไปยังไฟล์ .xlsx',
      500,
      false,
    );
  if (!fs.existsSync(/*turbopackIgnore: true*/ filePath))
    throw new AppError(
      'WORKBOOK_NOT_FOUND',
      'ไม่พบไฟล์ Excel ที่กำหนด',
      404,
      false,
    );
  return {
    filePath,
    backupDir:
      process.env.EXCEL_BACKUP_DIR ||
      path.join(path.dirname(filePath), 'backups'),
  };
}
