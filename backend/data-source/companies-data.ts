import type { CompaniesData, CompaniesResponse } from '@/shared/types/api';
import type { WorkbookSnapshot } from '@/shared/types/company';

export function companiesData(snapshot: WorkbookSnapshot): CompaniesData {
  return {
    records: snapshot.records,
    total: snapshot.total,
    syncStatus: snapshot.syncStatus,
    errorMessage: snapshot.errorMessage,
    sourceFileName: snapshot.sourceFileName,
    sourceType: snapshot.sourceType ?? 'excel',
    sourceUrl: snapshot.sourceUrl,
    lastBackupAt: snapshot.lastBackupAt ?? null,
  };
}

export function companiesResponse(
  snapshot: WorkbookSnapshot,
): CompaniesResponse {
  return {
    data: companiesData(snapshot),
    meta: {
      version: snapshot.version,
      lastModifiedAt: snapshot.lastModifiedAt,
    },
  };
}
