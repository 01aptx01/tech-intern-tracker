import { NextResponse } from 'next/server';
import { createCompanySchema } from '@/shared/companies/schema';
import { getActiveRepository } from '@/backend/data-source/source';
import { companiesData } from '@/backend/data-source/companies-data';
import { isValidMutationRequest } from '@/backend/http/origin-guard';
import { fail, ok, validationFailure } from '@/backend/http/response';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snapshot = await getActiveRepository().getSnapshot({ fresh: true });
    return ok(companiesData(snapshot), snapshot);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!isValidMutationRequest(request))
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_ORIGIN',
            message: 'คำขอนี้ไม่ได้มาจากแอปในเครื่อง',
            retryable: false,
          },
        },
        { status: 403 },
      );
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          error: {
            code: 'BAD_REQUEST',
            message: 'JSON ไม่ถูกต้อง',
            retryable: false,
          },
        },
        { status: 400 },
      );
    }
    const parsed = createCompanySchema.safeParse(body);
    if (!parsed.success) return validationFailure(parsed.error);
    const snapshot = await getActiveRepository().create(
      parsed.data.baseVersion,
      parsed.data.record,
    );
    return ok(
      {
        record: snapshot.records.at(-1),
        records: snapshot.records,
        total: snapshot.total,
      },
      snapshot,
    );
  } catch (error) {
    return fail(error);
  }
}
