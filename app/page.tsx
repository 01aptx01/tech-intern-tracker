import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import type { AppTab } from '@/components/layout/navigation-types';
import { getSnapshot } from '@/lib/excel/repository';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [snapshot, params] = await Promise.all([getSnapshot(), searchParams]);
  const initialTab: AppTab =
    params.tab === 'companies' ||
    params.tab === 'compare' ||
    params.tab === 'settings'
      ? params.tab
      : 'overview';
  return (
    <DashboardShell
      initialTab={initialTab}
      initialData={{
        data: {
          records: snapshot.records,
          total: snapshot.total,
          syncStatus: snapshot.syncStatus,
          errorMessage: snapshot.errorMessage,
          sourceFileName: snapshot.sourceFileName,
          sourceType: snapshot.sourceType ?? 'excel',
          sourceUrl: snapshot.sourceUrl,
          lastBackupAt: snapshot.lastBackupAt ?? null,
        },
        meta: {
          version: snapshot.version,
          lastModifiedAt: snapshot.lastModifiedAt,
        },
      }}
    />
  );
}
