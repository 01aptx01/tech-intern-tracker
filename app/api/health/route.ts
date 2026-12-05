import { NextResponse } from 'next/server';
import { getExcelConfig } from '@/backend/excel/config';
import { isWorkbookLocked } from '@/backend/excel/lock';
import { getActiveRepository, getSourceType } from '@/backend/data-source/source';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const source = getSourceType();
    const [snapshot, locked] = await Promise.all([
      getActiveRepository().getSnapshot({ fresh: true }),
      source === 'excel'
        ? isWorkbookLocked(getExcelConfig().filePath)
        : Promise.resolve(false),
    ]);
    return NextResponse.json(
      {
        status: snapshot.syncStatus === 'error' ? 'degraded' : 'ok',
        workbookReadable: true,
        workbookLocked: locked,
        version: snapshot.version,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        workbookReadable: false,
        workbookLocked: false,
        version: null,
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
