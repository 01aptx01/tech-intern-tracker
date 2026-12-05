import ExcelJS from 'exceljs';
import {
  allHeaders,
  DATA_START_ROW,
  extensionHeaders,
  HEADER_ROW,
  LAST_DATA_COLUMN,
  MAIN_SHEET,
  RECORD_ID_COLUMN,
  SOURCES_SHEET,
  SUMMARY_SHEET,
} from '@/backend/excel/constants';
import { writeRecordCells } from '@/backend/excel/record-cells';
import type { CompanyRecord } from '@/shared/types/company';

export const workbookMime =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export async function createWorkbook(records: CompanyRecord[]) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(MAIN_SHEET, {
    views: [{ state: 'frozen', xSplit: 2, ySplit: HEADER_ROW }],
  });
  workbook.addWorksheet(SUMMARY_SHEET);
  workbook.addWorksheet(SOURCES_SHEET);
  worksheet.mergeCells('A1:H1');
  worksheet.getCell('A1').value = 'Intern Tracker';
  worksheet.getCell('A1').font = { bold: true, size: 18 };
  const header = worksheet.getRow(HEADER_ROW);
  header.values = [...allHeaders, ...extensionHeaders];
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF146356' },
  };
  for (let column = 1; column <= LAST_DATA_COLUMN; column++) {
    worksheet.getColumn(column).width = column === 1 ? 10 : 24;
  }
  worksheet.getColumn(RECORD_ID_COLUMN).hidden = true;
  worksheet.autoFilter = {
    from: { row: HEADER_ROW, column: 1 },
    to: {
      row: Math.max(HEADER_ROW, DATA_START_ROW + records.length - 1),
      column: LAST_DATA_COLUMN,
    },
  };
  records.forEach((record, index) => {
    writeRecordCells(worksheet, DATA_START_ROW + index, record);
  });
  return new Blob([new Uint8Array(await workbook.xlsx.writeBuffer())], {
    type: workbookMime,
  });
}
