'use client';

import { Icon } from '@/frontend/components/ui/icon';
import { NAV_ITEMS, type AppTab } from './navigation-types';

export interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  compareCount?: number;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  compareCount = 0,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="เมนูหลัก"
      className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-surface border-t border-border grid grid-cols-4 h-16 px-2"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onSelectTab(item.id)}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-11 cursor-pointer transition-colors duration-state-change ${
              isActive ? 'text-accent' : 'text-text-secondary'
            }`}
          >
            <span className="relative inline-flex">
              <Icon name={item.icon} size={20} className="motion-nav-icon" />
              {item.id === 'compare' && compareCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-accent text-on-accent text-[10px] font-semibold leading-none inline-flex items-center justify-center tabular-nums">
                  {compareCount}
                </span>
              )}
            </span>
            <span className="font-label text-label-sm">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
