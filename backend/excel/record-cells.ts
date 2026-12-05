import type ExcelJS from 'exceljs';
import { joinTags, safeExcelText } from '@/shared/companies/normalize';
import type { CompanyRecord } from '@/shared/types/company';
import { fieldColumns } from './constants';
import { dateOnlyToExcelDate } from './date';

function setCell(
  cell: ExcelJS.Cell,
  field: keyof CompanyRecord,
  value: CompanyRecord[keyof CompanyRecord],
) {
  if (
    field === 'techRoles' ||
    field === 'programTypes' ||
    field === 'openPrograms'
  ) {
    cell.value = safeExcelText(joinTags(value as string[]));
    return;
  }
  if (
    field === 'applicationDeadline' ||
    field === 'verifiedAt' ||
    field === 'contactedAt' ||
    field === 'followUpAt' ||
    field === 'appliedAt' ||
    field === 'interviewAt' ||
    field === 'offerDeadline'
  ) {
    cell.value = dateOnlyToExcelDate(value as string | null);
    cell.numFmt = 'yyyy-mm-dd';
    return;
  }
  if (
    field === 'applicationUrl' ||
    field === 'primarySourceUrl' ||
    field === 'secondarySourceUrl' ||
    field === 'jobDescriptionUrl' ||
    field === 'companyPageUrl' ||
    field === 'companyWebsiteUrl'
  ) {
    const url = value as string | null;
    cell.value = url ? { text: url, hyperlink: url } : null;
    return;
  }
  if (typeof value === 'string' || value === null) {
    cell.value = safeExcelText(value);
    return;
  }
  cell.value = value as ExcelJS.CellValue;
}

export function writeRecordCells(
  worksheet: ExcelJS.Worksheet,
  rowNumber: number,
  record: CompanyRecord,
  fields?: (keyof CompanyRecord)[],
) {
  const keys = fields ?? (Object.keys(fieldColumns) as (keyof CompanyRecord)[]);
  for (const field of keys)
    setCell(
      worksheet.getCell(rowNumber, fieldColumns[field]),
      field,
      record[field],
    );
}
