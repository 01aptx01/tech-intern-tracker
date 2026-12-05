import { AppError } from '@/backend/errors';
import { getExcelRepository } from '@/backend/excel/repository';
import { getSourceType } from '@/backend/data-source/source';
import { fail } from '@/backend/http/response';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (getSourceType() !== 'excel')
      throw new AppError(
        'SOURCE_UNSUPPORTED',
        'ดาวน์โหลดไฟล์จาก Google Sheets โดยตรง',
        400,
        false,
      );
    const repository = getExcelRepository();
    const [bytes, snapshot] = await Promise.all([
      repository.download(),
      repository.getSnapshot(),
    ]);
    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(snapshot.sourceFileName)}`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return fail(error);
  }
}
