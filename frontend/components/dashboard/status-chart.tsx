'use client';

import { Card } from '@/frontend/components/ui/card';
import { countCompaniesByRole } from '@/shared/companies/analytics';
import {
  announcementStatuses,
  type AnnouncementStatus,
  type CompanyRecord,
} from '@/shared/types/company';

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

export interface StatusChartsProps {
  records: CompanyRecord[];
  onSelectAnnouncementStatus?: (status: AnnouncementStatus) => void;
  onSelectRole?: (role: string) => void;
}

export function StatusCharts({
  records,
  onSelectAnnouncementStatus,
  onSelectRole,
}: StatusChartsProps) {
  const total = records.length;

  const allSlices: StatusSlice[] = announcementStatuses.map((status) => ({
    status,
    label: STATUS_VISUALS[status].label,
    count: records.filter((record) => record.announcementStatus === status)
      .length,
    strokeClass: STATUS_VISUALS[status].strokeClass,
    dotClass: STATUS_VISUALS[status].dotClass,
  }));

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

  const roleCounts = countCompaniesByRole(records).slice(0, 5);
  const maxRoleCount = roleCounts[0]?.count ?? 1;

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {/* Donut Chart: สถานะประกาศ (คลิกเพื่อกรอง) */}
      <Card as="section" padding="responsive" className="flex flex-col gap-4">
        <h2 className="font-title text-title-lg text-text-primary">
          สถานะประกาศ{' '}
          <span className="font-label text-label-md text-text-secondary font-normal">
            (คลิกเพื่อกรอง)
          </span>
        </h2>
        <div className="flex items-center gap-4 lg:gap-5">
          <div className="relative w-24 h-24 lg:w-28 lg:h-28 shrink-0 flex items-center justify-center">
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
                strokeWidth="4.2"
                className="text-surface-subtle"
              />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.status}
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.2"
                  strokeDasharray={`${seg.length.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`}
                  strokeDashoffset={seg.offset.toFixed(2)}
                  className={`motion-chart-segment ${seg.strokeClass}`}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-headline text-title-lg text-text-primary tabular-nums">
                {total}
              </span>
              <span className="font-label text-label-sm text-text-secondary">
                บริษัท
              </span>
            </div>
          </div>

          <ul className="flex-1 flex flex-col gap-1 min-w-0">
            {legendSlices.map((slice) => (
              <li key={slice.status}>
                {onSelectAnnouncementStatus ? (
                  <button
                    type="button"
                    onClick={() => onSelectAnnouncementStatus(slice.status)}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1 -mx-2 rounded-[8px] hover:bg-surface-subtle transition-colors duration-state-change cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${slice.dotClass}`}
                        aria-hidden="true"
                      />
                      <span className="font-label text-label-md text-text-primary truncate">
                        {slice.label}
                      </span>
                    </div>
                    <span className="font-label text-label-md text-text-secondary tabular-nums shrink-0">
                      {slice.count} →
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 py-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${slice.dotClass}`}
                        aria-hidden="true"
                      />
                      <span className="font-label text-label-md text-text-primary truncate">
                        {slice.label}
                      </span>
                    </div>
                    <span className="font-label text-label-md text-text-secondary tabular-nums shrink-0">
                      {slice.count}
                    </span>
                  </div>
                )}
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

      {/* Horizontal Bar Chart: จำนวนตามสายงาน (คลิกเพื่อกรอง) */}
      <Card
        as="section"
        padding="responsive"
        className="flex flex-col gap-3 lg:gap-4"
      >
        <h2 className="font-title text-title-lg text-text-primary">
          จำนวนตามสายงาน{' '}
          <span className="font-label text-label-md text-text-secondary font-normal">
            (คลิกเพื่อกรอง)
          </span>
        </h2>
        {roleCounts.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {roleCounts.map(({ role, count }) => (
              <li key={role}>
                {onSelectRole ? (
                  <button
                    type="button"
                    aria-label={`กรองสายงาน ${role} (${count} บริษัท)`}
                    onClick={() => onSelectRole(role)}
                    className="w-full text-left flex flex-col gap-1.5 p-1.5 -m-1.5 rounded-[8px] hover:bg-surface-subtle transition-colors duration-state-change cursor-pointer"
                  >
                    <div className="flex justify-between gap-2 font-label text-label-md">
                      <span className="min-w-0 wrap-break-word text-text-primary">
                        {role}
                      </span>
                      <span className="shrink-0 text-accent tabular-nums">
                        {count} →
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2 rounded-full bg-surface-subtle overflow-hidden"
                    >
                      <div
                        className="motion-chart-bar h-full rounded-full bg-accent"
                        style={{ width: `${(count / maxRoleCount) * 100}%` }}
                      />
                    </div>
                  </button>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between gap-2 font-label text-label-md">
                      <span className="min-w-0 wrap-break-word text-text-primary">
                        {role}
                      </span>
                      <span className="shrink-0 text-text-secondary tabular-nums">
                        {count}
                        <span className="sr-only"> บริษัท</span>
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2 rounded-full bg-surface-subtle overflow-hidden"
                    >
                      <div
                        className="motion-chart-bar h-full rounded-full bg-accent"
                        style={{ width: `${(count / maxRoleCount) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body text-body-md text-text-secondary">
            ยังไม่มีข้อมูลสายงาน
          </p>
        )}
      </Card>
    </div>
  );
}
