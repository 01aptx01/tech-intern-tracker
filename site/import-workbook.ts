import ExcelJS from 'exceljs';
import { MAIN_SHEET } from '@/backend/excel/constants';
import { readWorkbookRecords } from '@/backend/excel/workbook-records';

export const maxWorkbookBytes = 20 * 1024 * 1024;

export async function importWorkbook(file: Blob, { google = false } = {}) {
  if (file.size > maxWorkbookBytes) throw new Error('เลือกไฟล์ขนาดไม่เกิน 20 MB');
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error('ไฟล์ Excel เสียหรืออ่านไม่สำเร็จ');
  }
  const sheet = workbook.getWorksheet(MAIN_SHEET);
  if (google && !sheet) {
    throw new Error(
      `ไม่พบแท็บ “${MAIN_SHEET}” กรุณาใช้ Google Sheets ตามรูปแบบไฟล์ของ Tracker`,
    );
  }
  return readWorkbookRecords(workbook, { requireSupportingSheets: !google })
    .records;
}
