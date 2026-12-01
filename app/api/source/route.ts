import { NextResponse } from 'next/server';
import { isValidMutationRequest } from '@/lib/api/origin-guard';
import { fail } from '@/lib/api/response';
import { selectSource } from '@/lib/sheets/source';

export const runtime = 'nodejs';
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
    const body: unknown = await request.json();
    const source =
      typeof body === 'object' && body !== null && 'source' in body
        ? body.source
        : null;
    if (source !== 'excel' && source !== 'google')
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'แหล่งข้อมูลไม่ถูกต้อง',
            retryable: false,
          },
        },
        { status: 400 },
      );
    await selectSource(source);
    return NextResponse.json({ source });
  } catch (error) {
    return fail(error);
  }
}
