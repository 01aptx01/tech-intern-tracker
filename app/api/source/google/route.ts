import { NextResponse } from 'next/server';
import { AppError } from '@/backend/errors';
import { isValidMutationRequest } from '@/backend/http/origin-guard';
import { fail } from '@/backend/http/response';
import { connectGoogleSheet } from '@/backend/data-source/google-setup';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (!isValidMutationRequest(request))
      throw new AppError(
        'INVALID_ORIGIN',
        'คำขอนี้ไม่ได้มาจากแอปในเครื่อง',
        403,
        false,
      );
    const body = (await request.json().catch(() => null)) as {
      spreadsheet?: unknown;
      credentials?: unknown;
    } | null;
    return NextResponse.json(await connectGoogleSheet(body));
  } catch (error) {
    return fail(error);
  }
}
