import { DashboardShell } from '@/frontend/components/dashboard/dashboard-shell';
import type { AppTab } from '@/frontend/components/layout/navigation-types';
import { companiesResponse } from '@/backend/data-source/companies-data';
import { SourceSetup } from '@/frontend/components/setup/source-setup';
import {
  getActiveRepository,
  getSetupOptions,
  hasSelectedSource,
} from '@/backend/data-source/source';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; setup?: string }>;
}) {
  const params = await searchParams;
  const configured = hasSelectedSource();
  const setup = async (recovery = false) => {
    const options = await getSetupOptions();
    return (
      <SourceSetup
        returnToSettings={params.setup === '1' && configured}
        {...options}
        recovery={recovery}
      />
    );
  };
  if (!configured || params.setup === '1') return setup();
  let snapshot;
  try {
    snapshot = await getActiveRepository().getSnapshot();
  } catch (error) {
    console.error('Unable to load the selected data source', error);
    return setup(true);
  }
  const initialTab: AppTab =
    params.tab === 'companies' ||
    params.tab === 'compare' ||
    params.tab === 'settings'
      ? params.tab
      : 'overview';
  return (
    <DashboardShell
      initialTab={initialTab}
      initialData={companiesResponse(snapshot)}
    />
  );
}
