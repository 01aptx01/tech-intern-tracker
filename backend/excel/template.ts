import path from 'node:path';
import ExcelJS from 'exceljs';
import { AppError } from '@/backend/errors';
import { DATA_START_ROW, LAST_DATA_COLUMN, MAIN_SHEET } from './constants';

export async function blankWorkbook() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(
    path.join(
      process.cwd(),
      'templates',
      'tech-internship-tracker-template.xlsx',
    ),
  );
  const sheet = workbook.getWorksheet(MAIN_SHEET);
  if (!sheet)
    throw new AppError('INVALID_WORKBOOK', 'ไม่พบชีตในไฟล์ต้นแบบ', 500, false);
  const lastRow = sheet.rowCount;
  for (let row = DATA_START_ROW; row <= lastRow; row++) {
    for (let column = 1; column <= LAST_DATA_COLUMN; column++)
      sheet.getCell(row, column).value = null;
  }
  workbook.calcProperties.fullCalcOnLoad = true;
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
