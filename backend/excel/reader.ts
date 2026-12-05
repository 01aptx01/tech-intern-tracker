import fs from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { AppError } from '@/backend/errors';
import type { CompanyRecord, WorkbookSnapshot } from '@/shared/types/company';
import { getExcelConfig } from './config';
import { DATA_START_ROW } from './constants';
import { readWorkbookRecords } from './workbook-records';
import { hashWorkbook } from './snapshot';

export interface WorkbookState {
  workbook: ExcelJS.Workbook;
  worksheet: ExcelJS.Worksheet;
  records: CompanyRecord[];
  rowById: Map<string, number>;
  version: string;
  lastModifiedAt: string;
  sourceFileName: string;
  needsIdRepair: boolean;
  needsValidationRepair: boolean;
  lastDataRow: number;
}

/**
 * Some Excel-compatible exporters emit OOXML with a prefixed spreadsheet
 * namespace and package-absolute relationship targets. ExcelJS expects the
 * canonical default namespace and package-relative targets. Normalize only
 * that exporter variation in memory; the source workbook bytes are never
 * changed by the reader.
 */
async function normalizeExporterOoxml(bytes: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(bytes);

  for (const name of Object.keys(zip.files)) {
    if (!name.endsWith('.xml') && !name.endsWith('.rels')) continue;
    const entry = zip.files[name];
    if (entry.dir) continue;

    let xml = await entry.async('string');
    if (name.endsWith('.xml')) {
      xml = xml
        .replaceAll('</x:', '</')
        .replaceAll('<x:', '<')
        .replaceAll(
          'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
          'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
        );
    }

    if (name.endsWith('.rels')) {
      const ownerPath = name
        .replace(/\/_rels\/([^/]+)$/, '/$1')
        .replace(/^_rels\/\.rels$/, '');
      const sourceDirectory = path.posix.dirname(ownerPath);
      xml = xml.replace(
        /Target="\/xl\/([^"]+)"/g,
        (_match, target: string) =>
          `Target="${path.posix.relative(sourceDirectory, `xl/${target}`)}"`,
      );
    }

    zip.file(name, xml);
  }

  return zip.generateAsync({ type: 'nodebuffer' });
}

async function loadExcelWorkbook(bytes: Buffer): Promise<{
  workbook: ExcelJS.Workbook;
  normalized: boolean;
}> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(bytes as never);
    return { workbook, normalized: false };
  } catch (firstError) {
    try {
      const normalizedBytes = await normalizeExporterOoxml(bytes);
      const normalizedWorkbook = new ExcelJS.Workbook();
      await normalizedWorkbook.xlsx.load(normalizedBytes as never);
      return { workbook: normalizedWorkbook, normalized: true };
    } catch {
      throw firstError;
    }
  }
}

function hasFunctionalDataValidations(worksheet: ExcelJS.Worksheet) {
  // Do not force a migration for legacy fixtures/workbooks that simply do not
  // have a validation on a column yet. Do repair exporter output that contains
  // an explicit but non-functional `any` validation.
  return [9, 18, 19].every((column) => {
    const validation = worksheet.getCell(DATA_START_ROW, column).dataValidation;
    return !validation || validation.type === 'list';
  });
}

function hasRequiredViewState(worksheet: ExcelJS.Worksheet) {
  const view = worksheet.views?.find((item) => item.state === 'frozen');
  const splitView = view as
    | (typeof view & { xSplit?: number; ySplit?: number })
    | undefined;
  return splitView?.xSplit === 2 && splitView.ySplit === 4;
}

function hasNativeSourceHyperlinks(worksheet: ExcelJS.Worksheet) {
  return [8, 15, 16].every((column) => {
    const value = worksheet.getCell(DATA_START_ROW, column).value;
    return (
      value === null ||
      (typeof value === 'object' &&
        'hyperlink' in value &&
        Boolean(value.hyperlink))
    );
  });
}

export async function loadWorkbookState(
  fileOverride?: string,
): Promise<WorkbookState> {
  const filePath = fileOverride ?? getExcelConfig().filePath;
  const [bytes, stat] = await Promise.all([
    fs.readFile(filePath),
    fs.stat(filePath),
  ]);

  let workbook: ExcelJS.Workbook;
  let normalized = false;
  try {
    const loaded = await loadExcelWorkbook(bytes);
    workbook = loaded.workbook;
    normalized = loaded.normalized;
  } catch {
    throw new AppError(
      'INVALID_WORKBOOK',
      'ไฟล์ Excel เสียหรืออ่านไม่สำเร็จ',
      500,
      false,
    );
  }

  const { worksheet, records, rowById, needsIdRepair, lastDataRow } =
    readWorkbookRecords(workbook);
  const needsValidationRepair =
    normalized && !hasFunctionalDataValidations(worksheet);

  return {
    workbook,
    worksheet,
    records,
    rowById,
    version: hashWorkbook(bytes),
    lastModifiedAt: stat.mtime.toISOString(),
    sourceFileName: path.basename(filePath),
    needsIdRepair:
      needsIdRepair ||
      (normalized &&
        (needsValidationRepair ||
          !hasRequiredViewState(worksheet) ||
          !hasNativeSourceHyperlinks(worksheet))),
    needsValidationRepair,
    lastDataRow,
  };
}

export function toSnapshot(
  state: WorkbookState,
  syncStatus: WorkbookSnapshot['syncStatus'] = 'synced',
): WorkbookSnapshot {
  return {
    records: state.records,
    version: state.version,
    lastModifiedAt: state.lastModifiedAt,
    total: state.records.length,
    sourceFileName: state.sourceFileName,
    syncStatus,
  };
}
