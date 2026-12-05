import { createRoot } from 'react-dom/client';
import { DashboardShell } from '@/frontend/components/dashboard/dashboard-shell';
import { NAV_ITEMS } from '@/frontend/components/layout/navigation-types';
import { QueryProvider } from '@/frontend/components/providers/query-provider';
import { ThemeProvider } from '@/frontend/components/providers/theme-provider';
import { browserCompanies } from './companies';
import { BrowserSettings } from './settings';
import '@/app/globals.css';

const tab = new URLSearchParams(window.location.search).get('tab');
const initialTab = NAV_ITEMS.find((item) => item.id === tab)?.id;
const initialData = await browserCompanies
  .fetchCompanies()
  .catch((error: unknown) => ({
    data: {
      records: [],
      total: 0,
      syncStatus: 'error' as const,
      errorMessage:
        error instanceof Error ? error.message : 'อ่านข้อมูลในเบราว์เซอร์ไม่สำเร็จ',
    },
    meta: { version: '', lastModifiedAt: new Date(0).toISOString() },
  }));

createRoot(document.getElementById('root')!).render(
  <QueryProvider>
    <ThemeProvider>
      <DashboardShell
        initialData={initialData}
        initialTab={initialTab}
        browser={{ client: browserCompanies, settings: <BrowserSettings /> }}
      />
    </ThemeProvider>
  </QueryProvider>,
);
