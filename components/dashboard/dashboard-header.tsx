'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SyncIndicator } from '@/components/sync/sync-indicator';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useHydrated } from '@/hooks/use-hydrated';
import type { WorkbookSnapshot } from '@/types/company';

type Props = {
  status: WorkbookSnapshot['syncStatus'];
  lastCheckedAt: string;
  fileModifiedAt: string;
  onSync: () => void;
  onAdd: () => void;
};

export function DashboardHeader({
  status,
  lastCheckedAt,
  fileModifiedAt,
  onSync,
  onAdd,
}: Props) {
  const hydrated = useHydrated();
  const [, renderTheme] = useState(0);
  const dark = !hydrated || document.documentElement.dataset.theme !== 'light';
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.documentElement.classList.toggle('dark', next === 'dark');
    window.localStorage.setItem('tracker-theme', next);
    renderTheme((version) => version + 1);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="max-w-[1440px] mx-auto min-h-16 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Icon name="track_changes" size={22} className="text-accent" />
          <div className="flex flex-col">
            <h1 className="font-title text-title-lg text-text-primary">
              Intern Tracker
            </h1>
            <p className="font-label text-label-sm text-text-secondary">
              ข้อมูลจาก Excel · จัดเก็บบนเครื่องนี้
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SyncIndicator
            status={status}
            lastCheckedAt={lastCheckedAt}
            fileModifiedAt={fileModifiedAt}
            onSync={onSync}
          />
          <button
            type="button"
            className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-surface-subtle cursor-pointer"
            onClick={toggle}
            aria-label={dark ? 'ใช้ธีมสว่าง' : 'ใช้ธีมมืด'}
          >
            <Icon name={dark ? 'light_mode' : 'dark_mode'} size={18} />
          </button>
          <Link
            className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] border border-border bg-surface text-text-secondary hover:bg-surface-subtle"
            href="/api/excel"
            prefetch={false}
            download
            aria-label="ดาวน์โหลด Excel"
          >
            <Icon name="download" size={18} />
          </Link>
          <Button
            variant="primary"
            size="md"
            icon="add"
            onClick={onAdd}
            aria-label="เพิ่มบริษัท"
          >
            เพิ่มบริษัท
          </Button>
        </div>
      </div>
    </header>
  );
}
