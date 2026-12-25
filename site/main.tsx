import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DashboardShell } from '@/frontend/components/dashboard/dashboard-shell';
import { NAV_ITEMS } from '@/frontend/components/layout/navigation-types';
import { QueryProvider } from '@/frontend/components/providers/query-provider';
import { ThemeProvider } from '@/frontend/components/providers/theme-provider';
import type { CompaniesResponse } from '@/shared/types/api';
import {
  cloudTracker,
  readSiteAccount,
  siteAccountLink,
  type SiteAccount,
} from './account';
import { browserCompanies } from './companies';
import { Onboarding } from './onboarding';
import { TrackerSettings } from './settings';
import '@/app/globals.css';

async function readCompanies(
  client: typeof browserCompanies,
): Promise<CompaniesResponse> {
  try {
    return await client.fetchCompanies();
  } catch (error) {
    return {
      data: {
        records: [],
        total: 0,
        syncStatus: 'error',
        errorMessage:
          error instanceof Error ? error.message : 'อ่านข้อมูลการสมัครไม่สำเร็จ',
      },
      meta: { version: '', lastModifiedAt: new Date(0).toISOString() },
    };
  }
}

async function start() {
  try {
    const account = await readSiteAccount();
    const cloud = account ? cloudTracker(account) : null;
    const client = cloud?.client ?? browserCompanies;
    const [data, browserData] = await Promise.all([
      readCompanies(client),
      cloud ? readCompanies(browserCompanies) : null,
    ]);
    return {
      account,
      cloud,
      client,
      data,
      browserCount: browserData?.data.total ?? 0,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'ตรวจสถานะบัญชีไม่สำเร็จ',
    };
  }
}

const initial = await start();

function AccountControls({
  account,
  showMigration,
}: {
  account: SiteAccount | null;
  showMigration: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[16px] border border-border bg-surface px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <span
          aria-hidden="true"
          className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${account ? 'bg-accent' : 'bg-text-secondary'}`}
        />
        <div className="min-w-0">
          <p className="font-label text-label-md text-text-primary">
            {account ? 'ซิงก์อัตโนมัติทุก 1 นาที' : 'เก็บข้อมูลในเบราว์เซอร์'}
          </p>
          <p className="wrap-break-word font-label text-label-sm text-text-secondary">
            {account?.email ?? 'เข้าสู่ระบบเพื่อใช้ข้อมูลเดียวกันบนทุกเครื่อง'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {showMigration && (
          <a
            href="?tab=settings#browser-import"
            className="font-label text-label-md text-accent underline"
          >
            ย้ายข้อมูลจากเบราว์เซอร์นี้
          </a>
        )}
        <a
          href={siteAccountLink(account ? 'signout' : 'signin')}
          target="_top"
          className="inline-flex min-h-11 items-center rounded-[10px] border border-border bg-canvas/50 px-3.5 font-label text-label-md text-text-primary hover:bg-surface-subtle transition-colors duration-state-change"
        >
          {account ? 'ออกจากระบบ' : 'เข้าสู่ระบบด้วย ChatGPT'}
        </a>
      </div>
    </div>
  );
}

function TrackerApp({
  account,
  cloud,
  client,
  data,
  browserCount,
}: Exclude<typeof initial, { error: string }>) {
  const [initialData, setInitialData] = useState(data);
  const [initialTab, setInitialTab] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    return NAV_ITEMS.find((item) => item.id === tab)?.id;
  });
  const migrationKey = 'intern-tracker-imported-by-' + account?.accountId;
  const [hasBrowserRecords, setHasBrowserRecords] = useState(() => {
    if (browserCount === 0) return false;
    try {
      return !localStorage.getItem(migrationKey);
    } catch {
      return true;
    }
  });

  function finishBrowserImport() {
    setHasBrowserRecords(false);
    try {
      localStorage.setItem(migrationKey, '1');
    } catch {
      // The server also remembers completed imports.
    }
  }

  const controls = (
    <AccountControls account={account} showMigration={hasBrowserRecords} />
  );

  if (
    !account &&
    !initialData.meta.version &&
    initialData.data.syncStatus !== 'error'
  ) {
    return (
      <>
        <div className="mx-auto max-w-3xl px-4 pt-4">{controls}</div>
        <Onboarding
          onReady={() => {
            setInitialTab('overview');
            const url = new URL(window.location.href);
            url.searchParams.delete('tab');
            window.history.replaceState(null, '', url);
            void readCompanies(client).then(setInitialData);
          }}
        />
      </>
    );
  }

  return (
    <DashboardShell
      initialData={initialData}
      initialTab={initialTab}
      site={{
        client,
        accountControls: controls,
        storage: cloud ? 'cloud' : 'browser',
        settings: (
          <TrackerSettings
            cloud={
              cloud
                ? {
                    ...cloud,
                    hasBrowserRecords,
                    onBrowserImported: finishBrowserImport,
                  }
                : undefined
            }
          />
        ),
      }}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <QueryProvider>
    <ThemeProvider>
      {'error' in initial ? (
        <main className="mx-auto max-w-3xl p-6 text-text-primary">
          <h1 className="font-title text-title-lg">
            เปิด Intern Tracker ไม่สำเร็จ
          </h1>
          <p role="alert" className="my-3">
            {initial.error}
          </p>
          <button
            className="text-accent underline"
            onClick={() => window.location.reload()}
          >
            ลองอีกครั้ง
          </button>
        </main>
      ) : (
        <TrackerApp {...initial} />
      )}
    </ThemeProvider>
  </QueryProvider>,
);
