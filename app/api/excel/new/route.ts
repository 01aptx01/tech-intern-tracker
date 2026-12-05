import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';
import { AppError } from '@/lib/api/errors';
import { isValidMutationRequest } from '@/lib/api/origin-guard';
import { fail } from '@/lib/api/response';
import { DATA_START_ROW, LAST_DATA_COLUMN, MAIN_SHEET } from '@/lib/excel/constants';
import { selectSource } from '@/lib/sheets/source';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let filePath = '';
  let selected = false;
  try {
    if (!isValidMutationRequest(request)) throw new AppError('INVALID_ORIGIN', 'คำขอนี้ไม่ได้มาจากแอปในเครื่อง', 403, false);
    const dir = path.join(process.cwd(), 'data');
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    const name = `internships-${randomUUID()}.xlsx`;
    filePath = path.join(dir, name);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(path.join(process.cwd(), 'templates', 'tech-internship-tracker-template.xlsx'));
    const sheet = workbook.getWorksheet(MAIN_SHEET);
    if (!sheet) throw new AppError('INVALID_WORKBOOK', 'ไม่พบชีตในไฟล์ต้นแบบ', 500, false);
    for (let row = DATA_START_ROW; row <= sheet.rowCount; row++) {
      for (let column = 1; column <= LAST_DATA_COLUMN; column++) sheet.getCell(row, column).value = null;
    }
    workbook.calcProperties.fullCalcOnLoad = true;
    await workbook.xlsx.writeFile(filePath);
    await selectSource('excel', name);
    selected = true;
    return NextResponse.json({ fileName: name });
  } catch (error) {
    if (filePath && !selected) await fs.rm(filePath, { force: true }).catch(() => {});
    return fail(error);
  }
}
