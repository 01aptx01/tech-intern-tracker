import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { emptyCompanyInput } from '@/shared/companies/mapper';
import { trackerApi } from '@/site/server/api';
import type { Database } from '@/site/server/storage';

const migration = readFileSync(
  new URL('../../drizzle/0000_site_sync.sql', import.meta.url),
  'utf8',
);
const origin = 'https://tracker.test';
const localRecord = {
  ...emptyCompanyInput(),
  id: '40e2517d-48ef-4f60-99c4-60e0bae34e97',
  order: 1,
  companyName: 'Example Co',
  techRoles: ['Embedded Systems'],
  personalNotes: 'Local notes',
};

function makeDatabase() {
  const sql = new DatabaseSync(':memory:', { allowBareNamedParameters: true });
  sql.exec(migration);
  function statement(query: string, params: SQLInputValue[] = []) {
    function rows<T>() {
      return sql.prepare(query).all(...params) as T[];
    }
    return {
      bind: (...values: SQLInputValue[]) => statement(query, values),
      all: async <T>() => ({ results: rows<T>() }),
      first: async <T>() => rows<T>()[0] ?? null,
      execute<T>() {
        const results = rows<T>();
        const changes = Number(
          sql.prepare('SELECT changes() AS count').get()?.count,
        );
        return { results, meta: { changes } };
      },
    };
  }
  const db: Database = {
    prepare: statement,
    async batch<T>(entries: ReturnType<typeof statement>[]) {
      sql.exec('BEGIN');
      try {
        const results = entries.map((entry) => entry.execute<T>());
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { db, close: () => sql.close() };
}

let database: ReturnType<typeof makeDatabase>;
beforeEach(() => {
  database = makeDatabase();
});
afterEach(() => database.close());

function send(
  path: string,
  options: {
    account?: string;
    expectedAccount?: string;
    method?: string;
    body?: unknown;
  } = {},
) {
  const { account, expectedAccount = account, method = 'GET', body } = options;
  const headers = new Headers({ Origin: origin });
  if (account) {
    headers.set('oai-authenticated-user-id', account);
    headers.set('oai-authenticated-user-email', account + '@example.test');
  }
  if (expectedAccount) headers.set('x-tracker-account', expectedAccount);
  if (body) {
    headers.set('content-type', 'application/json');
    headers.set('x-requested-with', 'tech-intern-tracker');
  }
  return trackerApi(
    new Request(origin + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    }),
    database.db,
  );
}

const company = { ...emptyCompanyInput(), companyName: 'Shared devices' };

describe('Site account sync', () => {
  it('scopes account access and prevents a stale tab from switching accounts', async () => {
    expect((await send('/api/companies')).status).toBe(401);
    expect(
      (await send('/api/companies', { account: 'two', expectedAccount: 'one' }))
        .status,
    ).toBe(401);
    const write = await send('/api/companies', {
      account: 'one',
      method: 'POST',
      body: { baseVersion: '', record: company },
    });
    expect(write.status).toBe(201);
    const created = await write.json();
    expect(created.data.record.companyName).toBe(company.companyName);
    const read = await send('/api/companies', { account: 'one' });
    expect(read.headers.get('cache-control')).toBe('private, no-store');
    expect((await read.json()).data.records).toEqual([created.data.record]);
    expect(
      (await (await send('/api/companies', { account: 'two' })).json()).data
        .records,
    ).toEqual([]);
    expect(
      (
        await send('/api/companies/' + created.data.record.id, {
          account: 'two',
          method: 'PATCH',
          body: { baseVersion: '', changes: { personalNotes: 'Other' } },
        })
      ).status,
    ).toBe(404);
  });

  it('rejects writes from stale versions and preserves concurrent changes', async () => {
    const first = await send('/api/companies', {
      account: 'one',
      method: 'POST',
      body: { baseVersion: '', record: company },
    });
    const { data, meta } = await first.json();
    const path = '/api/companies/' + data.record.id;
    const updates = await Promise.all(
      ['First device', 'Second device'].map((personalNotes) =>
        send(path, {
          account: 'one',
          method: 'PATCH',
          body: { baseVersion: meta.version, changes: { personalNotes } },
        }),
      ),
    );
    expect(updates.map(({ status }) => status).sort((a, b) => a - b)).toEqual([200, 409]);
    const saved = await updates.find(({ ok }) => ok)?.json();
    const read = await (
      await send('/api/companies', { account: 'one' })
    ).json();
    expect(read.data.records).toEqual([saved.data.record]);
  });

  it('imports device records once and preserves existing account records', async () => {
    const existing = await send('/api/companies', {
      account: 'one',
      method: 'POST',
      body: {
        baseVersion: '',
        record: {
          ...company,
          companyName: 'Already saved',
          personalNotes: 'Cloud notes',
        },
      },
    });
    const { meta } = await existing.json();
    const browserId = 'edbdd70f-a7e1-4e68-a71a-71ac875315a3';
    const incoming = [
      localRecord,
      { ...localRecord, companyName: 'already saved' },
    ];
    const migrate = () =>
      send('/api/site/import', {
        account: 'one',
        method: 'POST',
        body: { baseVersion: meta.version, browserId, records: incoming },
      });
    expect(await (await migrate()).json()).toEqual({ added: 1, skipped: 1 });
    expect(await (await migrate()).json()).toEqual({ added: 0, skipped: 2 });
    const { data } = await (
      await send('/api/companies', { account: 'one' })
    ).json();
    expect(data.records).toMatchObject([
      { companyName: 'Already saved', personalNotes: 'Cloud notes' },
      {
        companyName: 'Example Co',
        techRoles: ['Embedded Systems'],
        personalNotes: 'Local notes',
      },
    ]);
  });
});
