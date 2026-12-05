import { NextResponse } from 'next/server';
import { AppError } from '@/backend/errors';
import { isValidMutationRequest } from '@/backend/http/origin-guard';
import { fail } from '@/backend/http/response';
import { MAX_WORKBOOK_BYTES } from '@/backend/excel/managed-file';
import { blankWorkbook } from '@/backend/excel/template';
import {
  createWorkbook,
  importWorkbook,
} from '@/backend/data-source/workbook-setup';

export const runtime = 'nodejs';

export async function GET() {
  try {
    return new Response(await blankWorkbook(), {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          'attachment; filename="tech-intern-tracker-template.xlsx"',
      },
    });
  } catch (error) {
    return fail(error);
  }
}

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
      name?: unknown;
      chooseFolder?: unknown;
    } | null;
    const result = await createWorkbook(body, request.signal);
    return result
      ? NextResponse.json(result)
      : new Response(null, { status: 204 });
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: Request) {
  try {
    if (!isValidMutationRequest(request, 'multipart/form-data'))
      throw new AppError(
        'INVALID_ORIGIN',
        'คำขอนี้ไม่ได้มาจากแอปในเครื่อง',
        403,
        false,
      );
    if (
      Number(request.headers.get('content-length')) >
      MAX_WORKBOOK_BYTES + 65536
    )
      throw new AppError(
        'VALIDATION_ERROR',
        'ไฟล์ Excel ต้องมีขนาดไม่เกิน 20 MB',
        413,
        false,
      );
    const form = await request.formData().catch(() => null);
    return NextResponse.json(await importWorkbook(form?.get('workbook')));
  } catch (error) {
    return fail(error);
  }
}
