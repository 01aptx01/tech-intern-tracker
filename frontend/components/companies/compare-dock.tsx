'use client';

import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';
import type { CompanyRecord } from '@/shared/types/company';

export interface CompareDockProps {
  records: CompanyRecord[];
  selectedIds: string[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onCompare: () => void;
}

export function CompareDock({
  records,
  selectedIds,
  onRemove,
  onClear,
  onCompare,
}: CompareDockProps) {
  if (selectedIds.length === 0) return null;

  const selectedRecords = selectedIds
    .map((id) => records.find((r) => r.id === id))
    .filter((r): r is CompanyRecord => Boolean(r));

  if (selectedRecords.length === 0) return null;

  return (
    <aside
      aria-label="แถบเปรียบเทียบบริษัทที่เลือก"
      className="motion-enter sticky bottom-20 lg:bottom-6 z-20 rounded-[16px] bg-surface border border-accent shadow-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="font-label text-label-md font-semibold text-accent whitespace-nowrap tabular-nums">
          เปรียบเทียบ ({selectedRecords.length}/4):
        </span>
        {selectedRecords.map((record) => (
          <button
            key={record.id}
            type="button"
            onClick={() => onRemove(record.id)}
            aria-label={`เอา ${record.companyName} ออกจากการเปรียบเทียบ`}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-subtle border border-border text-text-primary hover:border-accent/60 font-label text-label-sm cursor-pointer transition-colors duration-state-change"
          >
            <span className="max-w-[140px] truncate">{record.companyName}</span>
            <Icon name="close" size={16} className="text-text-secondary" />
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 shrink-0 ml-auto">
        <button
          type="button"
          onClick={onClear}
          className="font-label text-label-md text-text-secondary hover:text-text-primary cursor-pointer px-2 py-1"
        >
          ล้างทั้งหมด
        </button>
        <Button
          variant="primary"
          size="sm"
          onClick={onCompare}
          className="px-4 tabular-nums"
        >
          เปรียบเทียบ {selectedRecords.length} บริษัท →
        </Button>
      </div>
    </aside>
  );
}
