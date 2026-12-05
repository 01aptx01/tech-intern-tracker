'use client';

import { useEffect } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { SelectInput } from '@/frontend/components/ui/input';
import { useDocumentScrollLock } from '@/frontend/hooks/use-document-scroll-lock';
import {
  announcementStatuses,
  userStatusValues,
  type AnnouncementStatus,
  type UserStatus,
} from '@/shared/types/company';
import type {
  CompanyFilters,
  DeadlineFilter,
  SortKey,
} from '@/frontend/companies/filter-types';

export interface MobileCardExtraFields {
  followUpAt: boolean;
  contactedAt: boolean;
}

export interface MobileFilterSheetProps {
  open: boolean;
  onClose: () => void;
  filters: CompanyFilters;
  onFilters: (next: CompanyFilters) => void;
  sortKey: SortKey;
  onSortKey: (next: SortKey) => void;
  roleOptions: string[];
  extraFields: MobileCardExtraFields;
  onExtraFields: (next: MobileCardExtraFields) => void;
  resultCount: number;
  onClearAll: () => void;
}

export function MobileFilterSheet({
  open,
  onClose,
  filters,
  onFilters,
  sortKey,
  onSortKey,
  roleOptions,
  extraFields,
  onExtraFields,
  resultCount,
  onClearAll,
}: MobileFilterSheetProps) {
  useDocumentScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleRole = (role: string) => {
    const exists = filters.techRoles.includes(role);
    onFilters({
      ...filters,
      techRoles: exists
        ? filters.techRoles.filter((item) => item !== role)
        : [...filters.techRoles, role],
    });
  };

  const toggleAnnouncement = (status: AnnouncementStatus) => {
    const exists = filters.announcementStatuses.includes(status);
    onFilters({
      ...filters,
      announcementStatuses: exists
        ? filters.announcementStatuses.filter((item) => item !== status)
        : [...filters.announcementStatuses, status],
    });
  };

  const toggleUserStatus = (status: Exclude<UserStatus, null>) => {
    const exists = filters.userStatuses.includes(status);
    onFilters({
      ...filters,
      userStatuses: exists
        ? filters.userStatuses.filter((item) => item !== status)
        : [...filters.userStatuses, status],
    });
  };

  const displayedRoles = roleOptions.slice(0, 5);

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end">
      <button
        type="button"
        tabIndex={-1}
        aria-label="ปิดตัวกรอง"
        onClick={onClose}
        className="motion-scrim fixed inset-0 bg-text-primary/25 dark:bg-canvas/70 cursor-default border-0 p-0"
      />
      <dialog
        open
        aria-modal="true"
        aria-label="กรอง เรียงลำดับ และข้อมูลเสริม"
        className="relative z-10 m-0 w-full max-w-none animate-sheet-enter bg-surface border-0 border-t border-border rounded-t-[16px] max-h-[85vh] flex flex-col overflow-hidden shadow-xl text-text-primary"
      >
        <div className="pt-4 px-4 pb-2 flex flex-col gap-4 shrink-0">
          <div className="w-10 h-1 rounded-full bg-border mx-auto shrink-0" />

          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-text-primary">
              กรองและเรียงลำดับ
            </h2>
            <button
              type="button"
              onClick={onClearAll}
              className="font-label text-label-md text-accent min-h-11 px-2 hover:underline cursor-pointer"
            >
              ล้างทั้งหมด
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4 flex flex-col gap-5">

        {/* Filter by Track */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-text-secondary">
            สายงาน
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onFilters({ ...filters, techRoles: [] })}
              className={`min-h-11 px-3 rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                filters.techRoles.length === 0
                  ? 'bg-accent text-on-accent'
                  : 'border border-border text-text-primary hover:bg-surface-subtle'
              }`}
            >
              ทั้งหมด
            </button>
            {displayedRoles.map((role) => {
              const selected = filters.techRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`min-h-11 px-3 rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    selected
                      ? 'bg-surface-subtle border border-accent text-accent'
                      : 'border border-border text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter by Announcement Status */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-text-secondary">
            สถานะประกาศ
          </span>
          <div className="flex flex-wrap gap-2">
            {announcementStatuses.map((status) => {
              const selected = filters.announcementStatuses.includes(status);
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleAnnouncement(status)}
                  className={`min-h-11 px-3 rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    selected
                      ? 'bg-surface-subtle border border-accent text-accent'
                      : 'border border-border text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter by Application Status */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-text-secondary">
            สถานะสมัคร
          </span>
          <div className="flex flex-wrap gap-2">
            {userStatusValues.map((status) => {
              const selected = filters.userStatuses.includes(status);
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleUserStatus(status)}
                  className={`min-h-11 px-3 rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    selected
                      ? 'bg-surface-subtle border border-accent text-accent'
                      : 'border border-border text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter by Deadline */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="mobile-filter-deadline"
            className="font-label text-label-md text-text-secondary"
          >
            ช่วงกำหนดส่ง
          </label>
          <SelectInput
            id="mobile-filter-deadline"
            value={filters.deadline}
            onChange={(event) =>
              onFilters({
                ...filters,
                deadline: event.target.value as DeadlineFilter,
              })
            }
            className="w-full bg-canvas"
          >
            <option value="all">ทั้งหมด</option>
            <option value="7">ภายใน 7 วัน</option>
            <option value="14">ภายใน 14 วัน</option>
            <option value="30">ภายใน 30 วัน</option>
            <option value="overdue">เกินกำหนด</option>
            <option value="none">ไม่มีกำหนดส่ง</option>
          </SelectInput>
        </div>

        {/* Sort */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="mobile-filter-sort"
            className="font-label text-label-md text-text-secondary"
          >
            เรียงลำดับตาม
          </label>
          <SelectInput
            id="mobile-filter-sort"
            value={sortKey}
            onChange={(event) => onSortKey(event.target.value as SortKey)}
            className="w-full bg-canvas"
          >
            <option value="applicationDeadline">กำหนดส่งใกล้ที่สุด</option>
            <option value="companyName">ชื่อบริษัท (ก-ฮ / A-Z)</option>
            <option value="followUpAt">วันที่ติดตามล่าสุด</option>
            <option value="default">สถานะประกาศและกำหนดส่ง</option>
          </SelectInput>
        </div>

        {/* Extra Fields on Card */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-text-secondary">
            แสดงข้อมูลเสริมในการ์ด
          </span>
          <label className="flex items-center justify-between min-h-11 px-3 rounded-[8px] border border-border bg-canvas cursor-pointer">
            <span className="font-body text-body-md text-text-primary">
              วันที่ติดตาม
            </span>
            <input
              type="checkbox"
              checked={extraFields.followUpAt}
              onChange={(event) =>
                onExtraFields({
                  ...extraFields,
                  followUpAt: event.target.checked,
                })
              }
              className="stitch-checkbox"
            />
          </label>
          <label className="flex items-center justify-between min-h-11 px-3 rounded-[8px] border border-border bg-canvas cursor-pointer">
            <span className="font-body text-body-md text-text-primary">
              วันที่ติดต่อ
            </span>
            <input
              type="checkbox"
              checked={extraFields.contactedAt}
              onChange={(event) =>
                onExtraFields({
                  ...extraFields,
                  contactedAt: event.target.checked,
                })
              }
              className="stitch-checkbox"
            />
          </label>
        </div>

        </div>

        <div className="p-4 pt-3 border-t border-border bg-surface shrink-0">
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={onClose}
          >
            แสดงผลลัพธ์ ({resultCount} บริษัท)
          </Button>
        </div>
      </dialog>
    </div>
  );
}
