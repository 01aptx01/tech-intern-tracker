import { generateKeyPairSync } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleSheetsClient } from '@/backend/google-sheets/client';

const dirs: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(
    dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});
describe('Google Sheets client', () => {
  it('authenticates on the server, reads values, and sends RAW writes', async () => {
    const dir = await fs.mkdtemp(
      path.join(os.tmpdir(), 'tracker-google-test-'),
    );
    dirs.push(dir);
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { format: 'pem', type: 'pkcs8' },
      publicKeyEncoding: { format: 'pem', type: 'spki' },
    });
    const credentialsPath = path.join(dir, 'key.json');
    await fs.writeFile(
      credentialsPath,
      JSON.stringify({
        client_email: 'example@example.test',
        private_key: privateKey,
      }),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: 'test-token', expires_in: 3600 }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            sheets: [
              {
                properties: {
                  sheetId: 1,
                  title: "ทีม'งาน",
                  gridProperties: { rowCount: 100, columnCount: 25 },
                },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ values: [['หัวตาราง']] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const client = new GoogleSheetsClient({
      spreadsheetId: 'abc_123456789',
      sheetName: "ทีม'งาน",
      credentialsPath,
    });
    expect(await client.read()).toEqual([['หัวตาราง']]);
    await client.update([{ range: "'ทีม''งาน'!A5", values: [['=literal']] }]);
    expect(fetchMock).toHaveBeenCalledTimes(5);
    const read = fetchMock.mock.calls[2];
    expect(String(read[0])).toContain(
      'sheets.googleapis.com/v4/spreadsheets/abc_123456789/values/',
    );
    expect(read[1].headers.Authorization).toBe('Bearer test-token');
    const write = JSON.parse(fetchMock.mock.calls[4][1].body as string) as {
      valueInputOption: string;
      data: unknown[];
    };
    const resize = JSON.parse(fetchMock.mock.calls[3][1].body as string) as {
      requests: unknown[];
    };
    expect(resize.requests).toHaveLength(1);
    expect(write.valueInputOption).toBe('RAW');
    expect(write.data).toHaveLength(1);
  });
});
