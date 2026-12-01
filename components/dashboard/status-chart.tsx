'use client';

import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { roleCategoryCounts } from '@/lib/companies/analytics';
import { announcementStatuses, type AnnouncementStatus, type CompanyRecord } from '@/types/company';

type ChartTooltipProps = {
  active?: boolean;
  label?: ReactNode;
  payload?: ReadonlyArray<{
    name?: ReactNode;
    value?: ReactNode;
    payload?: { category?: ReactNode; name?: ReactNode };
  }>;
};

export function ChartTooltip({ active, label, payload }: ChartTooltipProps) {
  const item = payload?.[0];
  if (!active || !item) return null;
  const title =
    label ?? item.payload?.category ?? item.payload?.name ?? item.name;
  return (
    <div className="chart-tooltip" role="tooltip">
      <strong>{title}</strong>
      <span>จำนวน {item.value ?? 0} บริษัท</span>
    </div>
  );
}

const DONUT_CIRCUMFERENCE = 2 * Math.PI * 14; // ~87.9646

interface StatusSlice {
  status: AnnouncementStatus;
  label: string;
  count: number;
  strokeClass: string;
  dotClass: string;
}

const STATUS_VISUALS: Record<
  AnnouncementStatus,
  { label: string; strokeClass: string; dotClass: string }
> = {
  เปิดรับ: {
    label: 'เปิดรับ',
    strokeClass: 'text-accent',
    dotClass: 'bg-accent',
  },
  Rolling: {
    label: 'Rolling',
    strokeClass: 'text-on-status-info-bg',
    dotClass: 'bg-on-status-info-bg',
  },
  ยังไม่เปิดรอบ: {
    label: 'ยังไม่เปิดรอบ',
    strokeClass: 'text-on-status-warning-bg',
    dotClass: 'bg-on-status-warning-bg',
  },
  ปิดรับแล้ว: {
    label: 'ปิดรับแล้ว',
    strokeClass: 'text-text-secondary',
    dotClass: 'bg-text-secondary',
  },
  ไม่พบประกาศปัจจุบัน: {
    label: 'ไม่พบประกาศปัจจุบัน',
    strokeClass: 'text-border',
    dotClass: 'bg-border',
  },
};

export function StatusCharts({ records }: { records: CompanyRecord[] }) {
  const total = records.length;

  const allSlices: StatusSlice[] = announcementStatuses.map((status) => ({
    status,
    label: STATUS_VISUALS[status].label,
    count: records.filter((record) => record.announcementStatus === status)
      .length,
    strokeClass: STATUS_VISUALS[status].strokeClass,
    dotClass: STATUS_VISUALS[status].dotClass,
  }));

  // Show statuses that have records, or default core statuses when empty
  const activeSlices = allSlices.filter((slice) => slice.count > 0);
  const legendSlices =
    activeSlices.length > 0 ? activeSlices : allSlices.slice(0, 3);

  const donutSegments = activeSlices.reduce<
    Array<StatusSlice & { length: number; offset: number }>
  >((acc, slice) => {
    const prevTotal = acc.reduce((sum, item) => sum + item.length, 0);
    const length = total > 0 ? (slice.count / total) * DONUT_CIRCUMFERENCE : 0;
    acc.push({ ...slice, length, offset: -prevTotal });
    return acc;
  }, []);

  const roleCounts = roleCategoryCounts(records)
    .slice()
    .sort((a, b) => b.count - a.count);
  const visibleRoles = roleCounts.filter((item) => item.count > 0);
  const displayedRoles = (
    visibleRoles.length > 0 ? visibleRoles : roleCounts
  ).slice(0, 5);
  const maxRoleCount = Math.max(...displayedRoles.map((r) => r.count), 1);

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {/* Donut Chart: สถานะประกาศรับสมัคร */}
      <Card as="section" padding="responsive" className="flex flex-col gap-4">
        <h2 className="font-title text-title-lg text-text-primary">
          สถานะประกาศรับสมัคร
        </h2>
        <div className="flex items-center gap-4 lg:gap-6">
          <div className="relative w-24 h-24 lg:w-32 lg:h-32 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 36 36"
              className="w-full h-full -rotate-90"
              aria-label="กราฟโดนัทสถานะประกาศ"
            >
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-border"
              />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.status}
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeDasharray={`${seg.length.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`}
                  strokeDashoffset={seg.offset.toFixed(2)}
                  className={seg.strokeClass}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-headline text-title-lg text-text-primary tabular-nums">
                {total}
              </span>
              <span className="hidden lg:inline font-label text-label-sm text-text-secondary">
                บริษัท
              </span>
            </div>
          </div>

          <ul className="flex-1 flex flex-col gap-1.5 lg:gap-2 min-w-0">
            {legendSlices.map((slice) => (
              <li
                key={slice.status}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${slice.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-md text-text-primary truncate">
                    {slice.label}
                  </span>
                </div>
                <span className="font-label text-label-md text-text-secondary tabular-nums shrink-0">
                  <span className="hidden lg:inline">{slice.count} บริษัท</span>
                  <span className="lg:hidden">{slice.count}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="sr-only">
          {allSlices
            .map((item) => `${item.status} ${item.count} บริษัท`)
            .join(', ')}
        </p>
      </Card>

      {/* Horizontal Bar Chart: จำนวนตามสายงาน */}
      <Card
        as="section"
        padding="responsive"
        className="flex flex-col gap-3 lg:gap-4"
      >
        <h2 className="font-title text-title-lg text-text-primary">
          จำนวนตามสายงาน
        </h2>
        <div className="flex flex-col gap-2 lg:gap-3">
          {displayedRoles.map((item) => {
            const pct =
              item.count > 0
                ? Math.max(8, Math.round((item.count / maxRoleCount) * 85))
                : 0;
            return (
              <div key={item.category} className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-text-primary">{item.category}</span>
                  <span className="text-text-secondary tabular-nums">
                    {item.count}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-state-change"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="sr-only">
          {displayedRoles
            .map((item) => `${item.category} ${item.count} บริษัท`)
            .join(', ')}
        </p>
      </Card>
    </div>
  );
}
