import { z } from 'zod';
import {
  companyRecordSchema,
  createCompanySchema,
  deleteCompanySchema,
  patchCompanySchema,
} from '@/shared/companies/schema';
import { type Database, TrackerError, TrackerStorage } from './storage';

const baseVersion = z.string().max(64);
const create = createCompanySchema.extend({ baseVersion });
const patch = patchCompanySchema.extend({ baseVersion });
const remove = deleteCompanySchema.extend({ baseVersion });
const importRecords = z
  .object({
    baseVersion,
    records: z.array(companyRecordSchema),
    browserId: z.string().uuid().optional(),
  })
  .strict();

const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
};
function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers });
}

function error(status: number, code: string, message: string) {
  return json({ error: { code, message, retryable: status >= 500 } }, status);
}

export async function trackerApi(request: Request, db: Database) {
  const { pathname, origin } = new URL(request.url);
  const accountId = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  if (pathname === '/api/site/session' && request.method === 'GET') {
    return json(accountId && email ? { accountId, email } : null);
  }
  if (
    !accountId ||
    !email ||
    request.headers.get('x-tracker-account') !== accountId
  ) {
    return error(401, 'SIGN_IN_REQUIRED', 'กรุณาเข้าสู่ระบบด้วยบัญชีที่ใช้เปิดหน้านี้');
  }

  const storage = new TrackerStorage(db, accountId);
  try {
    if (request.method === 'GET' && pathname === '/api/companies') {
      return json(await storage.list());
    }

    if (
      request.headers.get('origin') !== origin ||
      request.headers.get('x-requested-with') !== 'tech-intern-tracker' ||
      request.headers
        .get('content-type')
        ?.split(';')[0]
        .trim()
        .toLowerCase() !== 'application/json'
    ) {
      return error(403, 'INVALID_REQUEST', 'ส่งคำขอจากหน้า Intern Tracker เท่านั้น');
    }

    if (request.method === 'POST' && pathname === '/api/companies') {
      const input = create.parse(await request.json());
      return json(await storage.create(input.baseVersion, input.record), 201);
    }
    if (request.method === 'POST' && pathname === '/api/site/import') {
      const input = importRecords.parse(await request.json());
      return json(
        await storage.import(input.baseVersion, input.records, input.browserId),
      );
    }

    const match = /^\/api\/companies\/([^/]+)$/.exec(pathname);
    if (match && request.method === 'PATCH') {
      const input = patch.parse(await request.json());
      return json(
        await storage.patch(input.baseVersion, match[1], input.changes),
      );
    }
    if (match && request.method === 'DELETE') {
      const input = remove.parse(await request.json());
      return json(
        await storage.remove(
          input.baseVersion,
          match[1],
          input.confirmationName,
        ),
      );
    }
    return error(404, 'NOT_FOUND', 'ไม่พบรายการที่ขอ');
  } catch (cause) {
    if (cause instanceof TrackerError)
      return error(cause.status, cause.code, cause.message);
    if (cause instanceof z.ZodError || cause instanceof SyntaxError) {
      return error(
        400,
        'INVALID_INPUT',
        'ข้อมูลไม่ถูกต้อง กรุณาตรวจรายละเอียดแล้วลองอีกครั้ง',
      );
    }
    console.error('Tracker database request failed');
    return error(
      503,
      'STORAGE_ERROR',
      'อ่านหรือบันทึกข้อมูลบนคลาวด์ไม่สำเร็จ กรุณาลองอีกครั้ง',
    );
  }
}
