import ExcelJS from 'exceljs';
import { readWorkbookRecords } from '@/backend/excel/workbook-records';

export async function importWorkbook(file: File) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error('ไฟล์ Excel เสียหรืออ่านไม่สำเร็จ');
  }
  return readWorkbookRecords(workbook).records;
}
