import type { SourceType, WorkbookSnapshot } from './company';

export interface ApiSuccess<T> {
  data: T;
  meta: { version: string; lastModifiedAt: string };
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    retryable: boolean;
    operationId?: string;
    fieldErrors?: Record<string, string[]>;
  };
}

export type CompaniesData = Pick<
  WorkbookSnapshot,
  'records' | 'total' | 'syncStatus' | 'errorMessage'
> & {
  sourceFileName?: string;
  sourceType?: SourceType;
  sourceUrl?: string;
  lastBackupAt?: string | null;
};
export type CompaniesResponse = ApiSuccess<CompaniesData>;
