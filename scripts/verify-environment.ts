import fs from 'node:fs/promises';
import { getExcelConfig } from '@/backend/excel/config';
import { loadWorkbookState } from '@/backend/excel/reader';
import { getSourceType } from '@/backend/data-source/source';
import { getSheetsRepository } from '@/backend/google-sheets/repository';

if (getSourceType() === 'google') {
  const snapshot = await getSheetsRepository().initialize();
  console.log(
    `พร้อมใช้งาน Google Sheets: ${snapshot.sourceFileName} (${snapshot.total} บริษัท)`,
  );
} else {
  const config = getExcelConfig();
  await fs.access(config.filePath);
  await fs.mkdir(config.backupDir, { recursive: true });
  const state = await loadWorkbookState(config.filePath);
  console.log(
    `พร้อมใช้งาน: ${state.sourceFileName} (${state.records.length} บริษัท)`,
  );
}
