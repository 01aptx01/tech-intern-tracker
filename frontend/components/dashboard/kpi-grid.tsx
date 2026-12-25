'use client';

import { Icon } from '@/frontend/components/ui/icon';
import { daysUntil, followUpGroup } from '@/shared/companies/analytics';
import type { CompanyRecord } from '@/shared/types/company';

export interface KpiGridProps {
  records: CompanyRecord[];
  onFilterAll?: () => void;
  onFilterApplied?: () => void;
  onFocusActionCenter?: () => void;
  onFilterDeadline30?: () => void;
}

export function KpiGrid({
  records,
  onFilterAll,
  onFilterApplied,
  onFocusActionCenter,
  onFilterDeadline30,
}: KpiGridProps) {
  const total = records.length;
  const applied = records.filter(
    (record) =>
      record.userStatus === 'สมัครแล้ว รอการติดต่อ' ||
      record.userStatus === 'ไม่รับ' ||
      record.userStatus === 'กำลังดำเนินการ' ||
      record.userStatus === 'รับแล้ว',
  ).length;
  const appliedPct = total > 0 ? Math.round((applied / total) * 100) : 0;

  const followUpRecords = records.filter(
    (record) => followUpGroup(record) !== null,
  );
  const followUp = followUpRecords.length;
  const followUpToday = followUpRecords.filter(
    (record) => followUpGroup(record) === 'today',
  ).length;
  const followUpOverdue = followUpRecords.filter(
    (record) => followUpGroup(record) === 'overdue',
  ).length;

  const deadline30Records = records.filter((record) => {
    const days = daysUntil(record.applicationDeadline);
    return (
      (record.announcementStatus === 'เปิดรับ' ||
        record.announcementStatus === 'Rolling') &&
      days !== null &&
      days >= 0 &&
      days <= 30
    );
  });
  const deadline30 = deadline30Records.length;
  const urgent7 = deadline30Records.filter((record) => {
    const days = daysUntil(record.applicationDeadline);
    return days !== null && days >= 0 && days <= 7;
  }).length;

  const handleFollowUpClick = () => {
    if (onFocusActionCenter) {
      onFocusActionCenter();
    }
    const target = document.getElementById('follow-up-panel');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      aria-label="สรุปตัวเลขสำคัญ"
      className="motion-stagger grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4"
    >
      {/* Total Companies (highlighted accent border like R0) */}
      <button
        type="button"
        onClick={onFilterAll}
        className="group text-left rounded-[16px] bg-surface border border-accent p-4 lg:p-5 flex flex-col justify-between gap-3 cursor-pointer hover:bg-surface-subtle/30 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="font-label text-label-md text-text-secondary">
            บริษัททั้งหมด
          </span>
          <span className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-surface-subtle text-text-secondary shrink-0">
            <Icon name="apartment" size={16} />
          </span>
        </div>
        <div className="font-headline text-headline-lg-mobile lg:text-[32px] lg:leading-[38px] text-text-primary tabular-nums font-semibold">
          {total}
        </div>
        <div className="hidden lg:flex items-center justify-between gap-2 pt-1 font-label text-label-sm text-accent">
          <span className="underline-offset-2 group-hover:underline">
            ดูรายชื่อบริษัททั้งหมด
          </span>
          <span aria-hidden="true">→</span>
        </div>
      </button>

      {/* Applied */}
      <button
        type="button"
        onClick={onFilterApplied}
        className="group text-left rounded-[16px] bg-surface border border-border hover:border-accent/60 p-4 lg:p-5 flex flex-col justify-between gap-3 cursor-pointer transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="font-label text-label-md text-text-secondary">
            สมัครแล้ว
          </span>
          <span className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-status-success-bg text-on-status-success-bg shrink-0">
            <Icon name="check" size={16} />
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-headline text-headline-lg-mobile lg:text-[32px] lg:leading-[38px] text-text-primary tabular-nums font-semibold">
            {applied}
          </span>
          {total > 0 && (
            <span className="font-label text-label-md text-on-status-success-bg tabular-nums">
              ({appliedPct}%)
            </span>
          )}
        </div>
        <div className="hidden lg:flex items-center justify-between gap-2 pt-1 font-label text-label-sm text-text-secondary group-hover:text-text-primary">
          <span>กรองเฉพาะที่สมัครแล้ว</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>

      {/* Follow-up in 7 days */}
      <a
        href="#follow-up-panel"
        onClick={(e) => {
          if (onFocusActionCenter) {
            e.preventDefault();
            handleFollowUpClick();
          }
        }}
        aria-label={`ดูรายการติดตาม ${followUp} รายการ`}
        className="group text-left rounded-[16px] bg-surface border border-border hover:border-accent/60 p-4 lg:p-5 flex flex-col justify-between gap-3 cursor-pointer transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="font-label text-label-md text-text-secondary">
            <span className="hidden lg:inline">ติดตามใน 7 วัน</span>
            <span className="lg:hidden">ติดตาม 7 วัน</span>
          </span>
          <span className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-status-warning-bg text-on-status-warning-bg shrink-0">
            <Icon name="flag" size={16} />
          </span>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-headline text-headline-lg-mobile lg:text-[32px] lg:leading-[38px] text-text-primary tabular-nums font-semibold">
            {followUp}
          </span>
          {(followUpToday > 0 || followUpOverdue > 0) && (
            <span className="font-label text-label-sm text-on-status-warning-bg tabular-nums">
              {followUpOverdue > 0
                ? `เลยกำหนด ${followUpOverdue} รายการ`
                : `วันนี้ ${followUpToday} รายการ`}
            </span>
          )}
        </div>
        <div className="hidden lg:flex items-center justify-between gap-2 pt-1 font-label text-label-sm text-text-secondary group-hover:text-text-primary">
          <span>เปิดรายการติดตามทั้งหมด</span>
          <span aria-hidden="true">↓</span>
        </div>
      </a>

      {/* Deadline in 30 days */}
      <button
        type="button"
        onClick={onFilterDeadline30}
        className="group text-left rounded-[16px] bg-surface border border-border hover:border-accent/60 p-4 lg:p-5 flex flex-col justify-between gap-3 cursor-pointer transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="font-label text-label-md text-text-secondary">
            <span className="hidden lg:inline">กำหนดส่งใน 30 วัน</span>
            <span className="lg:hidden">ส่งใน 30 วัน</span>
          </span>
          <span className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-status-info-bg text-on-status-info-bg shrink-0">
            <Icon name="schedule" size={16} />
          </span>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-headline text-headline-lg-mobile lg:text-[32px] lg:leading-[38px] text-text-primary tabular-nums font-semibold">
            {deadline30}
          </span>
          {urgent7 > 0 && (
            <span className="font-label text-label-sm text-on-status-error-bg tabular-nums">
              ด่วน ≤ 7 วัน: {urgent7}
            </span>
          )}
        </div>
        <div className="hidden lg:flex items-center justify-between gap-2 pt-1 font-label text-label-sm text-text-secondary group-hover:text-text-primary">
          <span>กรองบริษัทใกล้หมดเขต</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>
    </section>
  );
}
