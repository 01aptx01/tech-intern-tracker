'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { DropdownMenu } from '@/frontend/components/ui/dropdown-menu';
import { Icon } from '@/frontend/components/ui/icon';
import { SelectInput } from '@/frontend/components/ui/input';
import { daysUntil } from '@/shared/companies/analytics';
import {
  announcementStatuses,
  userStatusValues,
  type AnnouncementStatus,
  type CompanyRecord,
  type UserStatus,
} from '@/shared/types/company';
import type {
  CompanyFilters,
  DeadlineFilter,
  SortKey,
} from '@/frontend/companies/filter-types';

export type CompanyViewMode = 'cards' | 'table' | 'board';

export interface ColumnVisibility {
  position: boolean;
  roles: boolean;
  announcementStatus: boolean;
  userStatus: boolean;
  deadline: boolean;
  contactedAt: boolean;
  followUpAt: boolean;
}

export const DEFAULT_COLUMNS: ColumnVisibility = {
  position: true,
  roles: true,
  announcementStatus: true,
  userStatus: true,
  deadline: true,
  contactedAt: true,
  followUpAt: true,
};

const COLUMN_LABELS: Record<keyof ColumnVisibility, string> = {
  position: 'ตำแหน่ง',
  roles: 'สายงาน',
  announcementStatus: 'สถานะประกาศ',
  userStatus: 'สถานะสมัคร',
  deadline: 'กำหนดส่ง',
  contactedAt: 'วันที่ติดต่อ',
  followUpAt: 'วันที่ติดตาม',
};

type Options = {
  techRoles: string[];
  programTypes: string[];
  locations: string[];
  workModes: string[];
};

type Props = {
  query: string;
  onQuery: (value: string) => void;
  filters: CompanyFilters;
  onFilters: (value: CompanyFilters) => void;
  options: Options;
  resultCount: number;
  total: number;
  records?: CompanyRecord[];
  sortKey?: SortKey;
  onSortKey?: (value: SortKey) => void;
  columns?: ColumnVisibility;
  onColumnsChange?: (next: ColumnVisibility) => void;
  onOpenMobileFilters?: () => void;
  viewMode?: CompanyViewMode;
  onViewModeChange?: (mode: CompanyViewMode) => void;
  onAdd?: () => void;
  minAllowanceChip?: boolean;
  onToggleMinAllowanceChip?: () => void;
};

export function CompanyToolbar({
  query,
  onQuery,
  filters,
  onFilters,
  options,
  total,
  records = [],
  sortKey = 'applicationDeadline',
  onSortKey,
  columns = DEFAULT_COLUMNS,
  onColumnsChange,
  onOpenMobileFilters,
  viewMode = 'cards',
  onViewModeChange,
  onAdd,
  minAllowanceChip = false,
  onToggleMinAllowanceChip,
}: Props) {
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      const target = event.target;
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k' &&
        !isEditing
      ) {
        event.preventDefault();
        const desktopEl = desktopSearchRef.current;
        if (
          desktopEl &&
          (desktopEl.offsetParent !== null ||
            !mobileSearchRef.current?.offsetParent)
        ) {
          desktopEl.focus();
        } else {
          mobileSearchRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const activeCount =
    filters.announcementStatuses.length +
    filters.userStatuses.length +
    filters.techRoles.length +
    filters.programTypes.length +
    filters.evidenceLevels.length +
    filters.locations.length +
    filters.workModes.length +
    (filters.deadline === 'all' ? 0 : 1) +
    (minAllowanceChip ? 1 : 0);

  const isAllActive = activeCount === 0;
  const openCount = records.filter(
    (r) =>
      r.announcementStatus === 'เปิดรับ' || r.announcementStatus === 'Rolling',
  ).length;
  const inProgressCount = records.filter(
    (r) => r.userStatus === 'กำลังดำเนินการ',
  ).length;
  const deadline30Count = records.filter((r) => {
    const d = daysUntil(r.applicationDeadline);
    return (
      (r.announcementStatus === 'เปิดรับ' ||
        r.announcementStatus === 'Rolling') &&
      d !== null &&
      d >= 0 &&
      d <= 30
    );
  }).length;

  const isOpenChip =
    filters.announcementStatuses.length === 2 &&
    filters.announcementStatuses.includes('เปิดรับ') &&
    filters.announcementStatuses.includes('Rolling');
  const isInProgressChip =
    filters.userStatuses.length === 1 &&
    filters.userStatuses[0] === 'กำลังดำเนินการ';
  const isDeadline30Chip = filters.deadline === '30';
  const isHybridChip =
    filters.workModes.length > 0 &&
    filters.workModes.some((m) => /hybrid|remote/i.test(m));

  const hybridWorkModes = options.workModes.filter((m) =>
    /hybrid|remote/i.test(m),
  );
  const topRoles = options.techRoles.slice(0, 2);

  const clearChips = () => {
    onFilters({
      ...filters,
      announcementStatuses: [],
      userStatuses: [],
      techRoles: [],
      programTypes: [],
      evidenceLevels: [],
      locations: [],
      workModes: [],
      deadline: 'all',
    });
    if (minAllowanceChip && onToggleMinAllowanceChip) {
      onToggleMinAllowanceChip();
    }
  };

  const chipClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-state-change border ${
      active
        ? 'bg-accent text-on-accent border-accent'
        : 'bg-surface text-text-secondary border-border hover:border-accent/60 hover:text-text-primary'
    }`;

  const viewModes: readonly {
    id: CompanyViewMode;
    label: string;
    icon: string;
  }[] = [
    { id: 'cards', label: 'การ์ด', icon: 'grid_view' },
    { id: 'table', label: 'ตาราง', icon: 'table_rows' },
    { id: 'board', label: 'บอร์ด', icon: 'view_kanban' },
  ];

  const selectedRole = filters.techRoles[0] ?? '';
  const selectedAnnouncement = filters.announcementStatuses[0] ?? '';
  const selectedUserStatus = filters.userStatuses[0] ?? '';

  return (
    <section aria-label="ค้นหาและตัวกรอง" className="flex flex-col gap-3">
      {/* Row 1: Spotlight Search + View Switcher + Add Button (Desktop) */}
      <div className="hidden lg:flex items-center gap-3">
        <label className="relative flex items-center flex-1 min-w-0">
          <Icon
            name="search"
            size={20}
            className="text-text-secondary absolute left-4 pointer-events-none"
          />
          <input
            ref={desktopSearchRef}
            type="text"
            inputMode="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onQuery('');
            }}
            placeholder="Spotlight Search — ค้นหาบริษัท ตำแหน่ง สายงาน หรือเบี้ยเลี้ยง..."
            aria-label="ค้นหาบริษัท"
            className="w-full min-h-12 pl-11 pr-16 rounded-[12px] border border-border bg-surface text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
          <kbd
            aria-hidden="true"
            className="absolute right-3.5 px-2 py-0.5 rounded-[6px] border border-border bg-canvas font-label text-label-sm text-text-secondary pointer-events-none"
          >
            ⌘ K
          </kbd>
        </label>

        {onViewModeChange && (
          <fieldset className="inline-flex items-center p-1 rounded-[12px] border border-border bg-surface gap-1 shrink-0 m-0">
            <legend className="sr-only">รูปแบบการแสดงผล</legend>
            {viewModes.map((mode) => {
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onViewModeChange(mode.id)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[9px] font-label text-label-md whitespace-nowrap cursor-pointer transition-colors duration-state-change ${
                    active
                      ? 'bg-accent text-on-accent'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  <Icon name={mode.icon} size={16} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </fieldset>
        )}

        {onAdd && (
          <Button
            variant="primary"
            size="md"
            icon="add"
            onClick={onAdd}
            className="min-h-12 px-5 shrink-0"
          >
            เพิ่มบริษัท
          </Button>
        )}
      </div>

      {/* Mobile / Tablet Search & Filter Trigger (< lg) */}
      <div className="flex lg:hidden items-center gap-2">
        <label className="relative flex items-center flex-1 min-w-0">
          <Icon
            name="search"
            size={20}
            className="text-text-secondary absolute left-3 pointer-events-none"
          />
          <input
            ref={mobileSearchRef}
            type="text"
            inputMode="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onQuery('');
            }}
            placeholder="ค้นหาบริษัทหรือตำแหน่ง..."
            aria-label="ค้นหาบริษัท (มือถือ)"
            className="w-full min-h-11 pl-10 pr-3 rounded-[10px] border border-border bg-surface text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </label>
        <button
          type="button"
          onClick={onOpenMobileFilters}
          aria-label="กรองและเรียงลำดับ"
          className={`inline-flex items-center justify-center gap-1 min-h-11 px-3 rounded-[10px] border bg-surface font-label text-label-md shrink-0 cursor-pointer transition-colors duration-state-change ${
            activeCount > 0
              ? 'border-accent text-accent'
              : 'border-border text-text-primary hover:bg-surface-subtle'
          }`}
        >
          <Icon name="tune" size={18} />
          <span>กรอง</span>
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-on-accent text-[11px] font-semibold tabular-nums">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile View Switcher */}
      {onViewModeChange && (
        <fieldset className="flex lg:hidden items-center p-1 rounded-[10px] border border-border bg-surface gap-1 m-0">
          <legend className="sr-only">รูปแบบการแสดงผล (มือถือ)</legend>
          {viewModes.map((mode) => {
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => onViewModeChange(mode.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 rounded-[8px] font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                  active
                    ? 'bg-accent text-on-accent'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon name={mode.icon} size={16} />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </fieldset>
      )}

      {/* Row 2: Quick Filter Pill Chips + Detailed Filters Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 min-w-0 max-w-full">
          <button
            type="button"
            onClick={clearChips}
            className={chipClass(isAllActive)}
          >
            <span className="tabular-nums">ทั้งหมด ({total})</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onFilters({
                ...filters,
                announcementStatuses: isOpenChip ? [] : ['เปิดรับ', 'Rolling'],
              })
            }
            className={chipClass(isOpenChip)}
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full ${isOpenChip ? 'bg-on-accent' : 'bg-accent'}`}
            />
            <span className="tabular-nums">กำลังเปิดรับ ({openCount})</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onFilters({
                ...filters,
                userStatuses: isInProgressChip ? [] : ['กำลังดำเนินการ'],
              })
            }
            className={chipClass(isInProgressChip)}
          >
            <span className="tabular-nums">
              กำลังดำเนินการ ({inProgressCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onFilters({
                ...filters,
                deadline: isDeadline30Chip ? 'all' : '30',
              })
            }
            className={chipClass(isDeadline30Chip)}
          >
            <span className="tabular-nums">ส่งใน 30 วัน ({deadline30Count})</span>
          </button>

          {hybridWorkModes.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onFilters({
                  ...filters,
                  workModes: isHybridChip ? [] : hybridWorkModes,
                })
              }
              className={chipClass(isHybridChip)}
            >
              Hybrid / Remote
            </button>
          )}

          {onToggleMinAllowanceChip && (
            <button
              type="button"
              onClick={onToggleMinAllowanceChip}
              className={chipClass(minAllowanceChip)}
            >
              เบี้ยเลี้ยง ≥ 800฿
            </button>
          )}

          {topRoles.map((role) => {
            const active = filters.techRoles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() =>
                  onFilters({
                    ...filters,
                    techRoles: active
                      ? filters.techRoles.filter((r) => r !== role)
                      : [...filters.techRoles, role],
                  })
                }
                className={chipClass(active)}
              >
                {role}
              </button>
            );
          })}
        </div>

        {/* Desktop Advanced Filters & Columns */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-expanded={moreFiltersOpen}
            onClick={() => setMoreFiltersOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 min-h-9 px-3 rounded-[10px] border font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
              moreFiltersOpen
                ? 'border-accent bg-surface-subtle text-accent'
                : 'border-border bg-surface text-text-secondary hover:text-text-primary'
            }`}
          >
            <Icon name="tune" size={16} />
            <span>ตัวกรองและเรียง</span>
          </button>

          {viewMode === 'table' && onColumnsChange && (
            <DropdownMenu
              open={columnMenuOpen}
              onOpenChange={setColumnMenuOpen}
              align="right"
              widthClass="w-56"
              menuLabel="เลือกคอลัมน์ที่จะแสดง"
              trigger={({ ref, onClick, ...aria }) => (
                <button
                  ref={ref}
                  type="button"
                  onClick={onClick}
                  className={`inline-flex items-center gap-1.5 min-h-9 px-3 rounded-[10px] border bg-surface font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                    columnMenuOpen
                      ? 'border-accent text-accent'
                      : 'border-border text-text-secondary hover:text-text-primary'
                  }`}
                  {...aria}
                >
                  <Icon name="view_column" size={16} />
                  <span>คอลัมน์</span>
                </button>
              )}
            >
              {(Object.keys(COLUMN_LABELS) as (keyof ColumnVisibility)[]).map(
                (key) => (
                  <label
                    key={key}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] hover:bg-surface-subtle font-label text-label-md text-text-primary cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={columns[key]}
                      onChange={(event) =>
                        onColumnsChange({
                          ...columns,
                          [key]: event.target.checked,
                        })
                      }
                      className="stitch-checkbox"
                    />
                    <span>{COLUMN_LABELS[key]}</span>
                  </label>
                ),
              )}
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Expandable Desktop Detailed Filter Row */}
      {moreFiltersOpen && (
        <div className="hidden lg:flex flex-wrap items-center gap-2 p-3 rounded-[12px] bg-surface border border-border">
          <SelectInput
            compact
            aria-label="กรองตามสายงาน"
            value={selectedRole}
            className="min-w-[140px]"
            onChange={(event) =>
              onFilters({
                ...filters,
                techRoles: event.target.value ? [event.target.value] : [],
              })
            }
          >
            <option value="">สายงาน: ทั้งหมด</option>
            {options.techRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            compact
            aria-label="กรองตามสถานะประกาศ"
            value={selectedAnnouncement}
            className="min-w-[150px]"
            onChange={(event) =>
              onFilters({
                ...filters,
                announcementStatuses: event.target.value
                  ? [event.target.value as AnnouncementStatus]
                  : [],
              })
            }
          >
            <option value="">ประกาศ: ทั้งหมด</option>
            {announcementStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            compact
            aria-label="กรองตามสถานะสมัคร"
            value={selectedUserStatus}
            className="min-w-[165px]"
            onChange={(event) =>
              onFilters({
                ...filters,
                userStatuses: event.target.value
                  ? [event.target.value as Exclude<UserStatus, null>]
                  : [],
              })
            }
          >
            <option value="">สถานะสมัคร: ทั้งหมด</option>
            {userStatusValues.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            compact
            aria-label="กรองตามกำหนดส่ง"
            value={filters.deadline}
            className="min-w-[150px]"
            onChange={(event) =>
              onFilters({
                ...filters,
                deadline: event.target.value as DeadlineFilter,
              })
            }
          >
            <option value="all">กำหนดส่ง: ทั้งหมด</option>
            <option value="7">ภายใน 7 วัน</option>
            <option value="14">ภายใน 14 วัน</option>
            <option value="30">ภายใน 30 วัน</option>
            <option value="overdue">เลยกำหนดแล้ว</option>
            <option value="none">ไม่ระบุกำหนดส่ง</option>
          </SelectInput>

          {onSortKey && (
            <SelectInput
              compact
              aria-label="เรียงลำดับ"
              value={sortKey}
              className="min-w-[175px] ml-auto"
              onChange={(event) => onSortKey(event.target.value as SortKey)}
            >
              <option value="applicationDeadline">เรียง: กำหนดส่งใกล้สุด</option>
              <option value="followUpAt">เรียง: วันที่ติดตามใกล้สุด</option>
              <option value="companyName">เรียง: ชื่อบริษัท (ก-ฮ)</option>
              <option value="announcementStatus">เรียง: สถานะประกาศ</option>
            </SelectInput>
          )}
        </div>
      )}
    </section>
  );
}
