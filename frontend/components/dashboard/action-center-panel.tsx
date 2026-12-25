'use client';

import { useMemo, useState } from 'react';
import { Badge, type BadgeTone } from '@/frontend/components/ui/badge';
import { Card } from '@/frontend/components/ui/card';
import { daysUntil, followUpGroup } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';

type ActionCategory = 'all' | 'deadline' | 'interview';

interface ActionItem {
  id: string;
  record: CompanyRecord;
  category: 'deadline' | 'interview';
  badgeLabel: string;
  badgeTone: BadgeTone;
  title: string;
  subtitle: string;
  date: string;
  days: number;
  highlightRow?: boolean;
}

function getCountdownLabel(days: number): { text: string; toneClass: string } {
  if (days < 0)
    return {
      text: `เลย ${Math.abs(days)} วัน →`,
      toneClass: 'text-on-status-error-bg',
    };
  if (days === 0)
    return { text: 'วันนี้ →', toneClass: 'text-on-status-warning-bg' };
  if (days <= 5)
    return {
      text: `อีก ${days} วัน →`,
      toneClass: 'text-on-status-error-bg',
    };
  if (days <= 10)
    return {
      text: `อีก ${days} วัน →`,
      toneClass: 'text-accent',
    };
  return { text: `อีก ${days} วัน →`, toneClass: 'text-text-secondary' };
}

export function ActionCenterPanel({
  records,
  onOpen,
}: {
  records: CompanyRecord[];
  onOpen: (record: CompanyRecord) => void;
}) {
  const [filter, setFilter] = useState<ActionCategory>('all');

  const allItems = useMemo<ActionItem[]>(() => {
    const items: ActionItem[] = [];
    for (const record of records) {
      const roleSummary =
        record.openPrograms[0] ||
        record.interestedPositions ||
        record.techRoles.slice(0, 2).join(', ') ||
        'คลิกเพื่อเปิดรายละเอียดบริษัท';

      // Follow-ups (overdue / today / within 7 days)
      const fGroup = followUpGroup(record);
      if (fGroup && record.followUpAt) {
        const d = daysUntil(record.followUpAt) ?? 0;
        items.push({
          id: `${record.id}-followup`,
          record,
          category: 'interview',
          badgeLabel:
            fGroup === 'overdue'
              ? 'เกินกำหนด'
              : fGroup === 'today'
                ? 'ติดตามวันนี้'
                : 'ติดตาม',
          badgeTone: fGroup === 'overdue' ? 'error' : 'warning',
          title: `${record.companyName} — ${record.nextAction || 'ติดตามสถานะการสมัคร'}`,
          subtitle: `${roleSummary} · คลิกเพื่อเปิดรายละเอียดบริษัท`,
          date: record.followUpAt,
          days: d,
          highlightRow: fGroup === 'today' || fGroup === 'overdue',
        });
      }

      // Pending interviews
      if (
        record.interviewAt &&
        (!record.interviewResult || record.interviewResult === 'รอสัมภาษณ์')
      ) {
        const d = daysUntil(record.interviewAt) ?? 0;
        items.push({
          id: `${record.id}-interview`,
          record,
          category: 'interview',
          badgeLabel: 'สัมภาษณ์',
          badgeTone: 'info',
          title: `${record.companyName} — นัดสัมภาษณ์`,
          subtitle: `${formatThaiShortDate(record.interviewAt)}${record.interviewDetails ? ` · ${record.interviewDetails}` : ''}`,
          date: record.interviewAt,
          days: d,
        });
      }

      // Offer response deadline
      if (record.offerDeadline) {
        const d = daysUntil(record.offerDeadline) ?? 0;
        items.push({
          id: `${record.id}-offer`,
          record,
          category: 'deadline',
          badgeLabel: 'ตอบรับ Offer',
          badgeTone: 'success',
          title: `${record.companyName} — กำหนดตอบรับข้อเสนอ`,
          subtitle: `${formatThaiShortDate(record.offerDeadline)} · สามารถกดเปรียบเทียบบริษัทได้ทันที`,
          date: record.offerDeadline,
          days: d,
        });
      }

      // Upcoming application deadlines (within 30 days, skip accepted/rejected)
      if (
        (record.announcementStatus === 'เปิดรับ' ||
          record.announcementStatus === 'Rolling') &&
        record.userStatus !== 'รับแล้ว' &&
        record.userStatus !== 'ไม่รับ' &&
        record.applicationDeadline
      ) {
        const d = daysUntil(record.applicationDeadline);
        if (d !== null && d >= 0 && d <= 30) {
          items.push({
            id: `${record.id}-deadline`,
            record,
            category: 'deadline',
            badgeLabel: 'กำหนดส่ง',
            badgeTone: d <= 7 ? 'error' : 'warning',
            title: `${record.companyName} — ปิดรับสมัคร${record.openPrograms[0] ? ` ${record.openPrograms[0]}` : ''}`,
            subtitle: `${formatThaiShortDate(record.applicationDeadline)} · สถานะ: ${record.userStatus ?? 'ยังไม่สมัคร'}`,
            date: record.applicationDeadline,
            days: d,
          });
        }
      }
    }

    return items.sort((a, b) => a.days - b.days);
  }, [records]);

  const visibleItems =
    filter === 'all'
      ? allItems
      : allItems.filter((item) => item.category === filter);

  const urgentCount = allItems.filter((item) => item.days <= 14).length;

  return (
    <Card
      id="follow-up-panel"
      as="section"
      padding="responsive"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h2 className="font-title text-title-lg text-text-primary">
            สิ่งที่ต้องทำตอนนี้ (Action Center)
          </h2>
          {urgentCount > 0 && (
            <Badge tone="warning" className="tabular-nums">
              {urgentCount} งานเร่งด่วน
            </Badge>
          )}
        </div>

        {/* Segmented Filter Tabs */}
        <div
          role="tablist"
          aria-label="กรองงานใน Action Center"
          className="inline-flex items-center p-1 rounded-[10px] bg-canvas border border-border gap-0.5 self-start sm:self-auto"
        >
          {(
            [
              { id: 'all', label: `ทั้งหมด (${allItems.length})` },
              { id: 'deadline', label: 'กำหนดส่ง' },
              { id: 'interview', label: 'สัมภาษณ์ / ติดตาม' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-[8px] font-label text-label-sm whitespace-nowrap cursor-pointer transition-colors duration-state-change ${
                  active
                    ? 'bg-accent text-on-accent'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleItems.length > 0 ? (
        <ul className="flex flex-col gap-2.5">
          {visibleItems.map((item) => {
            const countdown = getCountdownLabel(item.days);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpen(item.record)}
                  className={`w-full text-left rounded-[12px] border px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-state-change ${
                    item.highlightRow
                      ? 'bg-surface-subtle border-border hover:border-accent/60'
                      : 'bg-canvas/50 border-border hover:border-accent/60 hover:bg-surface-subtle/50'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <Badge tone={item.badgeTone} className="mt-0.5 sm:mt-0">
                      {item.badgeLabel}
                    </Badge>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-body text-body-md font-medium text-text-primary truncate">
                        {item.title}
                      </span>
                      <span className="font-label text-label-sm text-text-secondary truncate">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-label text-label-md font-medium whitespace-nowrap shrink-0 tabular-nums ${countdown.toneClass}`}
                  >
                    {countdown.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="py-8 px-4 rounded-[12px] bg-canvas/40 border border-dashed border-border text-center">
          <p className="font-body text-body-md text-text-secondary">
            {filter === 'all'
              ? 'ยังไม่มีรายการเร่งด่วนในตอนนี้ — เพิ่มวันติดตาม นัดสัมภาษณ์ หรือกำหนดส่งในหน้ารายละเอียดบริษัท'
              : 'ไม่มีรายการในหมวดหมู่นี้'}
          </p>
        </div>
      )}
    </Card>
  );
}
