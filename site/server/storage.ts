import { recordToInput } from '@/shared/companies/mapper';
import { normalizeCompanyName } from '@/shared/companies/normalize';
import type { CompanyInput, CompanyRecord } from '@/shared/types/company';

type D1Value = string | number | null;
interface Statement {
  bind(...values: D1Value[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
}
export interface Database {
  prepare(sql: string): Statement;
  batch<T>(
    statements: Statement[],
  ): Promise<Array<{ results: T[]; meta: { changes: number } }>>;
}

export class TrackerError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const versionConflict = () =>
  new TrackerError(409, 'VERSION_CONFLICT', 'ข้อมูลเปลี่ยนไปแล้ว กรุณาโหลดข้อมูลล่าสุด');

interface SnapshotRow {
  version: string;
  modified_at: string;
  position: number | null;
  body: string | null;
}

export class TrackerStorage {
  constructor(
    private readonly db: Database,
    private readonly owner: string,
  ) {}

  private snapshotQuery() {
    return this.db
      .prepare(
        'SELECT a.version, a.modified_at, c.position, c.body FROM tracker_accounts a ' +
          'LEFT JOIN tracker_companies c ON a.owner = c.owner WHERE a.owner = ? ORDER BY c.position',
      )
      .bind(this.owner);
  }

  private async read() {
    const { results } = await this.snapshotQuery().all<SnapshotRow>();
    return this.decodeSnapshot(results);
  }

  private decodeSnapshot(results: SnapshotRow[]) {
    const records = results
      .flatMap(({ body }) =>
        body === null ? [] : [JSON.parse(body) as CompanyRecord],
      )
      .map((record, index) => ({ ...record, order: index + 1 }));
    return {
      records,
      version: results[0]?.version ?? '',
      modifiedAt: results[0]?.modified_at ?? new Date(0).toISOString(),
      lastPosition: results.at(-1)?.position ?? 0,
    };
  }

  private toResponse({
    records,
    version,
    modifiedAt,
  }: Awaited<ReturnType<TrackerStorage['read']>>) {
    return {
      data: { records, total: records.length, syncStatus: 'synced' as const },
      meta: { version, lastModifiedAt: modifiedAt },
    };
  }

  async list() {
    return this.toResponse(await this.read());
  }

  private async readVersion(version: string) {
    const snapshot = await this.read();
    if (snapshot.version !== version) throw versionConflict();
    return snapshot;
  }

  private async write(
    version: string,
    changes: (nextVersion: string) => Statement[],
  ) {
    const nextVersion = crypto.randomUUID();
    const modifiedAt = new Date().toISOString();
    const guard = this.db
      .prepare(
        'INSERT INTO tracker_accounts (owner, version, modified_at) ' +
          "SELECT ?1, ?2, ?3 WHERE ?4 = '' OR EXISTS " +
          '(SELECT 1 FROM tracker_accounts WHERE owner = ?1 AND version = ?4) ' +
          'ON CONFLICT(owner) DO UPDATE SET version = excluded.version, modified_at = excluded.modified_at ' +
          'WHERE tracker_accounts.version = ?4',
      )
      .bind(this.owner, nextVersion, modifiedAt, version);
    const results = await this.db.batch<SnapshotRow>([
      guard,
      ...changes(nextVersion),
      this.snapshotQuery(),
    ]);
    if (results[0].meta.changes !== 1) throw versionConflict();
    return this.decodeSnapshot(results[results.length - 1].results);
  }

  private insert(record: CompanyRecord, position: number, version: string) {
    return this.db
      .prepare(
        'INSERT INTO tracker_companies (owner, id, company_key, position, body) ' +
          'SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS ' +
          '(SELECT 1 FROM tracker_accounts WHERE owner = ?1 AND version = ?6)',
      )
      .bind(
        this.owner,
        record.id,
        normalizeCompanyName(record.companyName),
        position,
        JSON.stringify(record),
        version,
      );
  }

  private requireUniqueName(record: CompanyRecord, records: CompanyRecord[]) {
    const name = normalizeCompanyName(record.companyName);
    if (
      records.some(
        (other) =>
          other.id !== record.id &&
          normalizeCompanyName(other.companyName) === name,
      )
    ) {
      throw new TrackerError(409, 'DUPLICATE_COMPANY', 'มีบริษัทชื่อนี้อยู่แล้ว');
    }
  }

  private requireRecord(id: string, records: CompanyRecord[]) {
    const record = records.find((candidate) => candidate.id === id);
    if (!record) throw new TrackerError(404, 'NOT_FOUND', 'ไม่พบรายการบริษัท');
    return record;
  }

  private mutationResult(
    snapshot: Awaited<ReturnType<TrackerStorage['read']>>,
    recordId: string,
  ) {
    const result = this.toResponse(snapshot);
    const record = this.requireRecord(recordId, result.data.records);
    return { ...result, data: { ...result.data, record } };
  }

  async create(version: string, input: CompanyInput) {
    const { records, lastPosition } = await this.readVersion(version);
    const record = {
      ...input,
      id: crypto.randomUUID(),
      order: records.length + 1,
    };
    this.requireUniqueName(record, records);
    const snapshot = await this.write(version, (next) => [
      this.insert(record, lastPosition + 1, next),
    ]);
    return this.mutationResult(snapshot, record.id);
  }

  async patch(version: string, id: string, changes: Partial<CompanyInput>) {
    const { records } = await this.readVersion(version);
    const record = { ...this.requireRecord(id, records), ...changes };
    this.requireUniqueName(record, records);
    const snapshot = await this.write(version, (next) => [
      this.db
        .prepare(
          'UPDATE tracker_companies SET company_key = ?3, body = ?4 WHERE owner = ?1 AND id = ?2 ' +
            'AND EXISTS (SELECT 1 FROM tracker_accounts WHERE owner = ?1 AND version = ?5)',
        )
        .bind(
          this.owner,
          id,
          normalizeCompanyName(record.companyName),
          JSON.stringify(record),
          next,
        ),
    ]);
    return this.mutationResult(snapshot, id);
  }

  async remove(version: string, id: string, confirmationName: string) {
    const { records } = await this.readVersion(version);
    if (this.requireRecord(id, records).companyName !== confirmationName) {
      throw new TrackerError(
        400,
        'INVALID_CONFIRMATION',
        'ชื่อที่ยืนยันไม่ตรงกับชื่อบริษัท',
      );
    }
    const snapshot = await this.write(version, (next) => [
      this.db
        .prepare(
          'DELETE FROM tracker_companies WHERE owner = ?1 AND id = ?2 ' +
            'AND EXISTS (SELECT 1 FROM tracker_accounts WHERE owner = ?1 AND version = ?3)',
        )
        .bind(this.owner, id, next),
    ]);
    return this.toResponse(snapshot);
  }

  async import(version: string, incoming: CompanyRecord[], browserId?: string) {
    if (
      browserId &&
      (await this.db
        .prepare(
          'SELECT 1 FROM tracker_browser_imports WHERE owner = ? AND browser_id = ?',
        )
        .bind(this.owner, browserId)
        .first())
    ) {
      return { added: 0, skipped: incoming.length };
    }

    const { records, lastPosition } = await this.readVersion(version);
    const seen = new Set(
      records.map(({ companyName }) => normalizeCompanyName(companyName)),
    );
    const additions: CompanyRecord[] = [];
    for (const record of incoming) {
      const name = normalizeCompanyName(record.companyName);
      if (seen.has(name)) continue;
      seen.add(name);
      additions.push({
        ...recordToInput(record),
        id: crypto.randomUUID(),
        order: records.length + additions.length + 1,
      });
    }
    if (additions.length || browserId) {
      await this.write(version, (next) => {
        const statements = additions.map((record, index) =>
          this.insert(record, lastPosition + index + 1, next),
        );
        if (browserId) {
          statements.push(
            this.db
              .prepare(
                'INSERT INTO tracker_browser_imports (owner, browser_id) SELECT ?1, ?2 WHERE EXISTS ' +
                  '(SELECT 1 FROM tracker_accounts WHERE owner = ?1 AND version = ?3)',
              )
              .bind(this.owner, browserId, next),
          );
        }
        return statements;
      });
    }
    return {
      added: additions.length,
      skipped: incoming.length - additions.length,
    };
  }
}
