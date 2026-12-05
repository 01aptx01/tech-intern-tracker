'use client';

import { Icon } from '@/frontend/components/ui/icon';
import { NAV_ITEMS, type AppTab } from './navigation-types';

export interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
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
            className={`flex flex-col items-center justify-center gap-1 min-h-11 cursor-pointer transition-colors duration-state-change ${
              isActive ? 'text-accent' : 'text-text-secondary'
            }`}
          >
            <Icon name={item.icon} size={20} className="motion-nav-icon" />
            <span className="font-label text-label-sm">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
