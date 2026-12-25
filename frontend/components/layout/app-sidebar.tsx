'use client';

import { useTheme } from '@/frontend/components/providers/theme-provider';
import { Icon } from '@/frontend/components/ui/icon';
import { useHydrated } from '@/frontend/hooks/use-hydrated';
import { formatThaiTime } from '@/frontend/companies/format';
import type { WorkbookSnapshot } from '@/shared/types/company';
import { NAV_ITEMS, type AppTab } from './navigation-types';

export interface AppSidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  syncStatus: WorkbookSnapshot['syncStatus'];
  lastSyncedAt: string;
  hasConflict?: boolean;
  onSync: () => void;
  browserStorage?: boolean;
  compareCount?: number;
}

export function AppSidebar({
  activeTab,
  onSelectTab,
  syncStatus,
  lastSyncedAt,
  hasConflict = false,
  onSync,
  browserStorage = false,
  compareCount = 0,
}: AppSidebarProps) {
  const { toggleTheme } = useTheme();
  const hydrated = useHydrated();
  const syncTime = hydrated ? formatThaiTime(lastSyncedAt) : '--:--';

  const dotClass =
    syncStatus === 'error'
      ? 'bg-danger'
      : syncStatus === 'locked' ||
          syncStatus === 'reading' ||
          syncStatus === 'writing' ||
          hasConflict
        ? 'bg-on-status-warning-bg'
        : 'bg-accent';

  const dotLabel =
    syncStatus === 'error'
      ? 'พบข้อผิดพลาด'
      : syncStatus === 'locked'
        ? 'ไฟล์ถูกล็อก'
        : syncStatus === 'reading' || syncStatus === 'writing'
          ? 'กำลังซิงก์'
          : hasConflict
            ? 'พบข้อมูลแก้ไขชนกัน'
            : 'ซิงก์ปกติ';

  return (
    <aside className="hidden lg:flex w-60 shrink-0 min-h-screen sticky top-0 h-screen bg-surface border-r border-border p-5 flex-col justify-between">
      <div className="flex flex-col gap-7">
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-[6px] bg-accent inline-flex items-center justify-center shrink-0"
          >
            <Icon
              name="track_changes"
              size={16}
              className="text-on-accent"
            />
          </span>
          <span className="font-title text-title-lg text-text-primary tracking-tight">
            Intern Tracker
          </span>
        </div>

        <nav aria-label="เมนูหลัก" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const label =
              item.id === 'compare' && compareCount > 0
                ? `${item.label} (${compareCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-3 min-h-11 px-3 rounded-[10px] font-label text-label-lg transition-colors duration-state-change cursor-pointer text-left ${
                  isActive
                    ? 'bg-surface-subtle text-accent'
                    : 'text-text-secondary hover:bg-surface-subtle/70 hover:text-text-primary'
                }`}
              >
                <Icon name={item.icon} size={20} className="motion-nav-icon" />
                <span className="tabular-nums">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2.5 pt-4 border-t border-border">
        {browserStorage ? (
          <p className="px-3 py-2 font-label text-label-md text-text-secondary">
            เก็บข้อมูลในเบราว์เซอร์
          </p>
        ) : (
          <button
            type="button"
            onClick={onSync}
            disabled={syncStatus === 'reading' || syncStatus === 'writing'}
            title="คลิกเพื่อซิงก์ข้อมูลล่าสุด"
            className="flex items-center justify-between px-2.5 py-1.5 rounded-[10px] hover:bg-surface-subtle transition-colors duration-state-change cursor-pointer disabled:cursor-wait"
          >
            <span className="font-label text-label-sm text-text-secondary tabular-nums">
              {syncStatus === 'reading' || syncStatus === 'writing'
                ? 'กำลังซิงก์...'
                : `ซิงก์ล่าสุด ${syncTime}`}
            </span>
            <span
              className={`inline-block w-2 h-2 rounded-full ${dotClass}`}
              aria-label={dotLabel}
            />
          </button>
        )}

        <button
          id="theme-toggle"
          type="button"
          onClick={toggleTheme}
          className="flex items-center justify-between min-h-11 px-3 rounded-[10px] border border-border bg-canvas/40 text-text-secondary hover:bg-surface-subtle hover:text-text-primary font-label text-label-md transition-colors duration-state-change cursor-pointer"
        >
          <span>สลับธีมสว่าง/มืด</span>
          <Icon name="contrast" size={18} />
        </button>
      </div>
    </aside>
  );
}
