'use client';

import { useEffect, useRef, useState } from 'react';
import { DropdownMenu } from '@/frontend/components/ui/dropdown-menu';
import { Icon } from '@/frontend/components/ui/icon';
import { SelectInput } from '@/frontend/components/ui/input';
import {
  announcementStatuses,
  userStatusValues,
  type AnnouncementStatus,
  type UserStatus,
} from '@/shared/types/company';
import type { CompanyFilters, DeadlineFilter, SortKey } from '@/frontend/companies/filter-types';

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
  sortKey?: SortKey;
  onSortKey?: (value: SortKey) => void;
  columns?: ColumnVisibility;
  onColumnsChange?: (next: ColumnVisibility) => void;
  onOpenMobileFilters?: () => void;
};

export function CompanyToolbar({
  query,
  onQuery,
  filters,
  onFilters,
  options,
  sortKey = 'applicationDeadline',
  onSortKey,
  columns = DEFAULT_COLUMNS,
  onColumnsChange,
  onOpenMobileFilters,
}: Props) {
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);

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
    (filters.deadline === 'all' ? 0 : 1);

  const visibleColumnCount = 1 + Object.values(columns).filter(Boolean).length;

  const selectedRole = filters.techRoles[0] ?? '';
  const selectedAnnouncement = filters.announcementStatuses[0] ?? '';
  const selectedUserStatus = filters.userStatuses[0] ?? '';

  return (
    <section aria-label="ค้นหาและตัวกรอง" className="flex flex-col gap-3">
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
            className="w-full min-h-11 pl-10 pr-3 rounded-[8px] border border-border bg-surface text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </label>
        <button
          type="button"
          onClick={onOpenMobileFilters}
          aria-label="กรองและเรียงลำดับ"
          className={`inline-flex items-center justify-center gap-1 min-h-11 px-3 rounded-[8px] border bg-surface font-label text-label-md shrink-0 cursor-pointer transition-colors duration-state-change ${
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

      {/* Desktop Toolbar (>= lg): single row at 1440px */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <label className="relative flex items-center min-w-[190px] flex-1 max-w-[270px]">
            <Icon
              name="search"
              size={20}
              className="text-text-secondary absolute left-3 pointer-events-none"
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
              placeholder="ค้นหาชื่อบริษัทหรือตำแหน่ง..."
              aria-label="ค้นหาบริษัท"
              className="w-full min-h-11 pl-10 pr-3 rounded-[8px] border border-border bg-surface text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </label>

          <SelectInput
            compact
            aria-label="กรองตามสายงาน"
            value={selectedRole}
            className="max-w-[132px]"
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
            className="max-w-[132px]"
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
            className="max-w-[152px]"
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
            aria-label="ช่วงกำหนดส่ง"
            value={filters.deadline}
            className="max-w-[136px]"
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
            <option value="overdue">เกินกำหนด</option>
            <option value="none">ไม่มีกำหนดส่ง</option>
          </SelectInput>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSortKey && (
            <SelectInput
              compact
              aria-label="เรียงลำดับ"
              value={sortKey}
              className="max-w-[172px]"
              onChange={(event) => onSortKey(event.target.value as SortKey)}
            >
              <option value="applicationDeadline">เรียง: กำหนดส่งใกล้สุด</option>
              <option value="companyName">เรียง: ชื่อบริษัท (A-Z)</option>
              <option value="followUpAt">เรียง: วันติดตาม</option>
              <option value="default">เรียง: สถานะประกาศ</option>
            </SelectInput>
          )}

          {onColumnsChange && (
            <DropdownMenu
              open={columnMenuOpen}
              onOpenChange={setColumnMenuOpen}
              align="right"
              widthClass="w-52"
              menuLabel="เลือกคอลัมน์ที่แสดง"
              trigger={({ ref, onClick, ...aria }) => (
                <button
                  ref={ref}
                  type="button"
                  onClick={onClick}
                  className={`inline-flex items-center gap-1.5 min-h-11 px-3 rounded-[8px] border bg-surface font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    columnMenuOpen
                      ? 'border-accent text-accent'
                      : 'border-border text-text-primary hover:bg-surface-subtle'
                  }`}
                  {...aria}
                >
                  <Icon name="view_column" size={18} />
                  <span className="tabular-nums">
                    คอลัมน์ ({visibleColumnCount}/8)
                  </span>
                </button>
              )}
            >
              <div className="px-2 py-1.5 flex items-center justify-between border-b border-border mb-1">
                <span className="font-label text-label-sm text-text-secondary">
                  แสดงคอลัมน์
                </span>
                <button
                  type="button"
                  onClick={() => onColumnsChange(DEFAULT_COLUMNS)}
                  className="font-label text-label-sm text-accent hover:underline cursor-pointer"
                >
                  ทั้งหมด
                </button>
              </div>
              <label className="flex items-center justify-between px-2.5 py-2 rounded-[8px] text-text-secondary font-label text-label-md opacity-70 cursor-not-allowed">
                <span>บริษัท</span>
                <input
                  type="checkbox"
                  checked
                  disabled
                  className="stitch-checkbox"
                />
              </label>
              {(Object.keys(COLUMN_LABELS) as (keyof ColumnVisibility)[]).map(
                (key) => (
                  <label
                    key={key}
                    className="flex items-center justify-between px-2.5 py-2 rounded-[8px] text-text-primary hover:bg-surface-subtle font-label text-label-md cursor-pointer"
                  >
                    <span>{COLUMN_LABELS[key]}</span>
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
                  </label>
                ),
              )}
            </DropdownMenu>
          )}
        </div>
      </div>
    </section>
  );
}
