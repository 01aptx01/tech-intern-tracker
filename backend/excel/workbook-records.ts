import type ExcelJS from 'exceljs';
import { AppError } from '@/backend/errors';
import {
  cleanText,
  normalizeCompanyName,
  splitTags,
} from '@/shared/companies/normalize';
import { companyRecordSchema } from '@/shared/companies/schema';
import type { CompanyRecord } from '@/shared/types/company';
import {
  DATA_START_ROW,
  extensionHeaders,
  FULL_COMPANY_NAME_COLUMN,
  MAIN_SHEET,
  OPEN_PROGRAMS_COLUMN,
  RECORD_ID_COLUMN,
  REQUIRED_SHEETS,
} from './constants';
import { excelDateToDateOnly } from './date';
import { normalizeHeader, validateAndMapHeaders } from './headers';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function resolveCellValue(
  cell: ExcelJS.Cell,
  preferHyperlink = false,
): unknown {
  const value = cell.value;
  if (value === null || value === undefined) return null;
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value instanceof Date
  )
    return value;
  if ('error' in value)
    throw new AppError(
      'INVALID_WORKBOOK',
      `พบ formula error ที่ ${cell.address}`,
      500,
      false,
    );
  if ('formula' in value || 'sharedFormula' in value) {
    const result = value.result;
    if (result && typeof result === 'object' && 'error' in result)
      throw new AppError(
        'INVALID_WORKBOOK',
        `พบ formula error ที่ ${cell.address}`,
        500,
        false,
      );
    return result ?? null;
  }
  if ('richText' in value)
    return value.richText.map((part) => part.text).join('');
  if ('hyperlink' in value)
    return preferHyperlink ? value.hyperlink : value.text;
  return null;
}

function fieldErrorMessage(
  row: number,
  issues: { path: PropertyKey[]; message: string }[],
) {
  return `ข้อมูลแถว ${row} ไม่ถูกต้อง: ${issues.map((issue) => `${String(issue.path[0])}: ${issue.message}`).join(', ')}`;
}

export function readWorkbookRecords(
  workbook: ExcelJS.Workbook,
  { requireSupportingSheets = true } = {},
) {
  for (const sheetName of requireSupportingSheets
    ? REQUIRED_SHEETS
    : [MAIN_SHEET]) {
    if (!workbook.getWorksheet(sheetName))
      throw new AppError('INVALID_WORKBOOK', `ไม่พบชีต ${sheetName}`, 500, false);
  }
  const worksheet = workbook.getWorksheet(MAIN_SHEET)!;
  const { hasRecordIdHeader } = validateAndMapHeaders(worksheet);
  const records: CompanyRecord[] = [];
  const rowById = new Map<string, number>();
  const companyNames = new Set<string>();
  // ExcelJS reports a zero-width ID column as visible. Repair it on the next write.
  let needsIdRepair =
    !hasRecordIdHeader || !worksheet.getColumn(RECORD_ID_COLUMN).hidden;
  let lastDataRow = DATA_START_ROW - 1;

  for (
    let rowNumber = DATA_START_ROW;
    rowNumber <= worksheet.rowCount;
    rowNumber += 1
  ) {
    const row = worksheet.getRow(rowNumber);
    const companyName = cleanText(resolveCellValue(row.getCell(2)));
    const rawId = cleanText(resolveCellValue(row.getCell(RECORD_ID_COLUMN)));
    if (!companyName && !rawId) continue;
    if (!companyName)
      throw new AppError(
        'INVALID_WORKBOOK',
        `แถว ${rowNumber} มี record ID แต่ไม่มีชื่อบริษัท`,
        500,
        false,
      );

    let id = rawId;
    if (!id || !uuidPattern.test(id) || rowById.has(id)) {
      id = globalThis.crypto.randomUUID();
      needsIdRepair = true;
    }
    const value = (column: number, hyperlink = false) =>
      resolveCellValue(row.getCell(column), hyperlink);
    const candidate: CompanyRecord = {
      id,
      order: Number(value(1)) || records.length + 1,
      companyName,
      fullCompanyName: cleanText(value(FULL_COMPANY_NAME_COLUMN)),
      business: cleanText(value(3)),
      techRoles: splitTags(value(4)),
      thailandLocation: cleanText(value(5)),
      workMode: cleanText(value(6)),
      contact: cleanText(value(7)),
      applicationUrl: cleanText(value(8, true)),
      announcementStatus: cleanText(
        value(9),
      ) as CompanyRecord['announcementStatus'],
      applicationWindow: cleanText(value(10)),
      applicationDeadline: excelDateToDateOnly(value(11)),
      internshipPeriod: cleanText(value(12)),
      programTypes: splitTags(value(13)),
      openPrograms: splitTags(value(OPEN_PROGRAMS_COLUMN)),
      qualificationsNotes: cleanText(value(14)),
      primarySourceUrl: cleanText(value(15, true)),
      secondarySourceUrl: cleanText(value(16, true)),
      verifiedAt: excelDateToDateOnly(value(17)),
      evidenceLevel: cleanText(value(18)) as CompanyRecord['evidenceLevel'],
      userStatus: cleanText(value(19)) as CompanyRecord['userStatus'],
      contactedAt: excelDateToDateOnly(value(20)),
      followUpAt: excelDateToDateOnly(value(21)),
      personalNotes: cleanText(value(22)),
      appliedAt: excelDateToDateOnly(
        normalizeHeader(worksheet.getCell(4, 37).value) ===
          normalizeHeader(extensionHeaders[11])
          ? value(37)
          : null,
      ),
      interviewAt: excelDateToDateOnly(
        normalizeHeader(worksheet.getCell(4, 38).value) ===
          normalizeHeader(extensionHeaders[12])
          ? value(38)
          : null,
      ),
      interviewResult: cleanText(
        normalizeHeader(worksheet.getCell(4, 39).value) ===
          normalizeHeader(extensionHeaders[13])
          ? value(39)
          : null,
      ),
      interviewDetails: cleanText(
        normalizeHeader(worksheet.getCell(4, 40).value) ===
          normalizeHeader(extensionHeaders[14])
          ? value(40)
          : null,
      ),
      offerDeadline: excelDateToDateOnly(
        normalizeHeader(worksheet.getCell(4, 41).value) ===
          normalizeHeader(extensionHeaders[15])
          ? value(41)
          : null,
      ),
      nextAction: cleanText(
        normalizeHeader(worksheet.getCell(4, 42).value) ===
          normalizeHeader(extensionHeaders[16])
          ? value(42)
          : null,
      ),

      interestedPositions: cleanText(
        normalizeHeader(worksheet.getCell(4, 26).value) ===
          normalizeHeader(extensionHeaders[0])
          ? value(26)
          : null,
      ),
      appliedPositions: cleanText(
        normalizeHeader(worksheet.getCell(4, 27).value) ===
          normalizeHeader(extensionHeaders[1])
          ? value(27)
          : null,
      ),
      travelNotes: cleanText(
        normalizeHeader(worksheet.getCell(4, 28).value) ===
          normalizeHeader(extensionHeaders[2])
          ? value(28)
          : null,
      ),
      allowance: cleanText(
        normalizeHeader(worksheet.getCell(4, 29).value) ===
          normalizeHeader(extensionHeaders[3])
          ? value(29)
          : null,
      ),
      allowanceAmount: cleanText(
        normalizeHeader(worksheet.getCell(4, 35).value) ===
          normalizeHeader(extensionHeaders[9])
          ? value(35)
          : null,
      ),
      allowanceUnit: cleanText(
        normalizeHeader(worksheet.getCell(4, 36).value) ===
          normalizeHeader(extensionHeaders[10])
          ? value(36)
          : null,
      ),
      jobDescriptionUrl: cleanText(
        normalizeHeader(worksheet.getCell(4, 30).value) ===
          normalizeHeader(extensionHeaders[4])
          ? value(30, true)
          : null,
      ),
      companyPageUrl: cleanText(
        normalizeHeader(worksheet.getCell(4, 31).value) ===
          normalizeHeader(extensionHeaders[5])
          ? value(31, true)
          : null,
      ),
      companyWebsiteUrl: cleanText(
        normalizeHeader(worksheet.getCell(4, 32).value) ===
          normalizeHeader(extensionHeaders[6])
          ? value(32, true)
          : null,
      ),
      phone: cleanText(
        normalizeHeader(worksheet.getCell(4, 33).value) ===
          normalizeHeader(extensionHeaders[7])
          ? value(33)
          : null,
      ),
      email: cleanText(
        normalizeHeader(worksheet.getCell(4, 34).value) ===
          normalizeHeader(extensionHeaders[8])
          ? value(34)
          : null,
      ),
    };
    const parsed = companyRecordSchema.safeParse(candidate);
    if (!parsed.success)
      throw new AppError(
        'INVALID_WORKBOOK',
        fieldErrorMessage(rowNumber, parsed.error.issues),
        500,
        false,
      );
    const normalizedName = normalizeCompanyName(parsed.data.companyName);
    if (companyNames.has(normalizedName))
      throw new AppError(
        'INVALID_WORKBOOK',
        `พบชื่อบริษัทซ้ำที่แถว ${rowNumber}`,
        500,
        false,
      );
    companyNames.add(normalizedName);
    records.push(parsed.data);
    rowById.set(id, rowNumber);
    lastDataRow = rowNumber;
  }

  return { worksheet, records, rowById, needsIdRepair, lastDataRow };
}
