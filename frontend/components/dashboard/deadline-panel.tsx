'use client';

import { UserStatusBadge } from '@/frontend/components/companies/status-badge';
import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';
import { daysUntil } from '@/shared/companies/analytics';
import {
  formatDeadlineCountdown,
  formatThaiShortDate,
} from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';

export interface DeadlinePanelProps {
  records: CompanyRecord[];
  onOpen: (record: CompanyRecord) => void;
  onViewAll?: () => void;
}

function getPrimaryRoleLabel(record: CompanyRecord): string {
  if (record.openPrograms.length > 0) return record.openPrograms[0];
  if (record.techRoles.length > 0) return record.techRoles.slice(0, 2).join(', ');
  if (record.business) return record.business;
  return record.applicationWindow || 'เปิดรับสมัคร';
}

export function DeadlinePanel({
  records,
  onOpen,
  onViewAll,
}: DeadlinePanelProps) {
  const upcoming = records
    .filter((record) => {
      const days = daysUntil(record.applicationDeadline);
      return (record.announcementStatus === 'เปิดรับ' || record.announcementStatus === 'Rolling') && days !== null && days >= 0 && days <= 30;
    })
    .sort((a, b) =>
      (a.applicationDeadline ?? '').localeCompare(b.applicationDeadline ?? ''),
    );

  return (
    <Card
      as="section"
      padding="responsive"
      className="flex flex-col gap-3 lg:gap-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-title text-title-lg text-text-primary">
          กำหนดส่งภายใน 30 วัน
        </h2>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="font-label text-label-md text-accent hover:underline cursor-pointer shrink-0"
          >
            <span className="hidden lg:inline">ดูบริษัททั้งหมด</span>
            <span className="lg:hidden">ทั้งหมด</span>
          </button>
        )}
      </div>

      {upcoming.length > 0 ? (
        <div className="divide-y divide-border">
          {upcoming.map((record) => {
            const countdown = formatDeadlineCountdown(
              record.applicationDeadline,
            );
            const roleLabel = getPrimaryRoleLabel(record);
            const countdownColor =
              countdown?.tone === 'error'
                ? 'text-on-status-error-bg'
                : countdown?.tone === 'warning'
                  ? 'text-on-status-warning-bg'
                  : 'text-text-secondary';

            return (
              <button
                key={record.id}
                type="button"
                onClick={() => onOpen(record)}
                className="w-full py-3 flex items-center justify-between gap-2 lg:gap-4 hover:bg-surface-subtle/50 px-2 -mx-2 rounded-[8px] transition-colors duration-state-change text-left cursor-pointer min-h-11"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-body text-body-md lg:text-body-lg font-medium text-text-primary truncate">
                      {record.companyName}
                    </span>
                    <span className="hidden lg:inline-flex">
                      <UserStatusBadge status={record.userStatus} />
                    </span>
                  </div>
                  <span className="font-label text-label-md text-text-secondary truncate">
                    <span className="hidden lg:inline">{roleLabel}</span>
                    <span className="lg:hidden">
                      {roleLabel}
                      {countdown ? ` • ${countdown.text}` : ''}
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="lg:hidden">
                    <UserStatusBadge status={record.userStatus} />
                  </span>
                  <div className="hidden lg:block text-right">
                    <div className="font-label text-label-md text-text-primary tabular-nums">
                      {formatThaiShortDate(record.applicationDeadline)}
                    </div>
                    {countdown && (
                      <div
                        className={`font-label text-label-sm tabular-nums ${countdownColor}`}
                      >
                        {countdown.text}
                      </div>
                    )}
                  </div>
                  <Icon
                    name="chevron_right"
                    size={18}
                    className="hidden lg:inline-block text-text-secondary"
                  />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="py-6 flex items-center gap-3 text-text-secondary">
          <Icon name="event_available" size={22} />
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-lg text-text-primary">
              ไม่มีกำหนดส่งภายใน 30 วัน
            </span>
            <span className="font-label text-label-sm text-text-secondary">
              เพิ่มวันปิดรับสมัครในข้อมูลบริษัทเพื่อให้แสดงรายการที่นี่
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
