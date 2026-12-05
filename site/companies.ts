import { ClientApiError, type CompaniesClient } from '@/frontend/api/companies';
import { normalizeCompanyName } from '@/shared/companies/normalize';
import {
  companyInputSchema,
  companyRecordSchema,
} from '@/shared/companies/schema';
import type { CompaniesResponse } from '@/shared/types/api';
import type { CompanyRecord } from '@/shared/types/company';
import { z } from 'zod';

const storeName = 'tracker';
const snapshotKey = 'companies';

type Snapshot = {
  records: CompanyRecord[];
  version: string;
  lastModifiedAt: string;
  workbookName?: string;
};

const emptySnapshot: Snapshot = {
  records: [],
  version: '',
  lastModifiedAt: new Date(0).toISOString(),
};

let connection: Promise<IDBDatabase> | undefined;

async function openDatabase() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('intern-tracker', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      database.onclose = () => {
        connection = undefined;
      };
      resolve(database);
    };
    request.onerror = () => reject(new Error('เปิดพื้นที่จัดเก็บในเบราว์เซอร์ไม่สำเร็จ'));
  }).catch((error: unknown) => {
    connection = undefined;
    throw error;
  }));
}

async function accessSnapshot<T>(
  change: (snapshot: Snapshot) => {
    records?: CompanyRecord[];
    workbookName?: string;
    value: T;
  },
  mode: IDBTransactionMode = 'readonly',
) {
  const database = await openDatabase();
  return new Promise<{ snapshot: Snapshot; value: T }>((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    const read = store.get(snapshotKey);
    let result: { snapshot: Snapshot; value: T };
    let cause: unknown;

    read.onsuccess = () => {
      const current = (read.result as Snapshot | undefined) ?? emptySnapshot;
      try {
        const { records, workbookName, value } = change(current);
        const snapshot = records
          ? {
              ...current,
              records,
              workbookName: workbookName ?? current.workbookName,
              version: crypto.randomUUID(),
              lastModifiedAt: new Date().toISOString(),
            }
          : current;
        if (records) store.put(snapshot, snapshotKey);
        result = { snapshot, value };
      } catch (error) {
        cause = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () =>
      reject(cause ?? new Error('บันทึกหรืออ่านข้อมูลในเบราว์เซอร์ไม่สำเร็จ'));
  });
}

function toResponse({ records, version, lastModifiedAt }: Snapshot) {
  return {
    data: { records, total: records.length },
    meta: { version, lastModifiedAt },
  };
}

function apiError(code: string, message: string, status: number) {
  return new ClientApiError({ code, message, retryable: false }, status);
}

function requireVersion(current: Snapshot, baseVersion: string) {
  if (current.version !== baseVersion) {
    throw apiError('VERSION_CONFLICT', 'ข้อมูลเปลี่ยนไปแล้ว กรุณาโหลดข้อมูลล่าสุด', 409);
  }
}

function requireRecord(records: CompanyRecord[], id: string) {
  const record = records.find((company) => company.id === id);
  if (!record) throw apiError('NOT_FOUND', 'ไม่พบรายการบริษัท', 404);
  return record;
}

function requireUniqueName(records: CompanyRecord[], record: CompanyRecord) {
  if (
    records.some(
      (company) =>
        company.id !== record.id &&
        normalizeCompanyName(company.companyName) ===
          normalizeCompanyName(record.companyName),
    )
  ) {
    throw apiError('DUPLICATE_COMPANY', 'มีบริษัทชื่อนี้อยู่แล้ว', 409);
  }
}

export const browserCompanies: CompaniesClient = {
  async fetchCompanies(): Promise<CompaniesResponse> {
    const { snapshot } = await accessSnapshot(() => ({ value: undefined }));
    const { data, meta } = toResponse(snapshot);
    return {
      data: {
        ...data,
        syncStatus: 'synced',
        sourceFileName: snapshot.workbookName,
      },
      meta,
    };
  },
  async createCompany(baseVersion, input) {
    const { snapshot, value: record } = await accessSnapshot((current) => {
      requireVersion(current, baseVersion);
      const record = {
        ...companyInputSchema.parse(input),
        id: crypto.randomUUID(),
        order: current.records.length + 1,
      };
      requireUniqueName(current.records, record);
      return { records: [...current.records, record], value: record };
    }, 'readwrite');
    const { data, meta } = toResponse(snapshot);
    return { data: { ...data, record }, meta };
  },
  async patchCompany(id, baseVersion, changes) {
    const { snapshot, value: record } = await accessSnapshot((current) => {
      requireVersion(current, baseVersion);
      const existing = requireRecord(current.records, id);
      const record = companyRecordSchema.parse({ ...existing, ...changes });
      requireUniqueName(current.records, record);
      const records = current.records.map((company) =>
        company.id === id ? record : company,
      );
      return { records, value: record };
    }, 'readwrite');
    const { data, meta } = toResponse(snapshot);
    return { data: { ...data, record }, meta };
  },
  async removeCompany(id, baseVersion, confirmationName) {
    const { snapshot } = await accessSnapshot((current) => {
      requireVersion(current, baseVersion);
      if (requireRecord(current.records, id).companyName !== confirmationName) {
        throw apiError('INVALID_CONFIRMATION', 'ชื่อที่ยืนยันไม่ตรงกับชื่อบริษัท', 400);
      }
      const records = current.records
        .filter((company) => company.id !== id)
        .map((company, index) => ({ ...company, order: index + 1 }));
      return { records, value: undefined };
    }, 'readwrite');
    return toResponse(snapshot);
  },
};

export async function startTracker(
  workbookName: string,
  records: CompanyRecord[],
) {
  const { value } = await accessSnapshot((current) => {
    if (current.version) return { value: false };
    return { records, workbookName, value: true };
  }, 'readwrite');
  return value;
}

const backupSchema = z
  .object({
    version: z.literal(1),
    records: z.array(companyRecordSchema),
  })
  .strict();

export async function createBackup(client: CompaniesClient = browserCompanies) {
  const { data } = await client.fetchCompanies();
  return JSON.stringify({ version: 1, records: data.records }, null, 2);
}

export function readBackup(text: string) {
  try {
    return backupSchema.parse(JSON.parse(text)).records;
  } catch {
    throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรอง intern-tracker ที่อ่านได้');
  }
}

export async function importCompanies(incoming: CompanyRecord[]) {
  const { value } = await accessSnapshot(({ records }) => {
    const existingNames = new Set(
      records.map((record) => normalizeCompanyName(record.companyName)),
    );
    const nextRecords = [...records];
    for (const company of incoming) {
      const name = normalizeCompanyName(company.companyName);
      if (existingNames.has(name)) continue;
      existingNames.add(name);
      nextRecords.push({
        ...company,
        id: crypto.randomUUID(),
        order: nextRecords.length + 1,
      });
    }
    const added = nextRecords.length - records.length;
    return {
      records: added ? nextRecords : undefined,
      value: { added, skipped: incoming.length - added },
    };
  }, 'readwrite');
  return value;
}
