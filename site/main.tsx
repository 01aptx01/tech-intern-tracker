import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DashboardShell } from '@/frontend/components/dashboard/dashboard-shell';
import { NAV_ITEMS } from '@/frontend/components/layout/navigation-types';
import { QueryProvider } from '@/frontend/components/providers/query-provider';
import { ThemeProvider } from '@/frontend/components/providers/theme-provider';
import type { CompaniesResponse } from '@/shared/types/api';
import { browserCompanies } from './companies';
import { Onboarding } from './onboarding';
import { BrowserSettings } from './settings';
import '@/app/globals.css';

async function readCompanies(): Promise<CompaniesResponse> {
  try {
    return await browserCompanies.fetchCompanies();
  } catch (error) {
    return {
      data: {
        records: [],
        total: 0,
        syncStatus: 'error',
        errorMessage:
          error instanceof Error ? error.message : 'อ่านข้อมูลในเบราว์เซอร์ไม่สำเร็จ',
      },
      meta: { version: '', lastModifiedAt: new Date(0).toISOString() },
    };
  }
}

const firstLoad = await readCompanies();

function App() {
  const [initialData, setInitialData] = useState(firstLoad);
  const [initialTab, setInitialTab] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    return NAV_ITEMS.find((item) => item.id === tab)?.id;
  });

  if (!initialData.meta.version && initialData.data.syncStatus !== 'error') {
    return (
      <Onboarding
        onReady={() => {
          setInitialTab('overview');
          const url = new URL(window.location.href);
          url.searchParams.delete('tab');
          window.history.replaceState(null, '', url);
          void readCompanies().then(setInitialData);
        }}
      />
    );
  }

  return (
    <DashboardShell
      initialData={initialData}
      initialTab={initialTab}
      browser={{ client: browserCompanies, settings: <BrowserSettings /> }}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <QueryProvider>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </QueryProvider>,
);
