'use client';

import { useState, type DragEvent } from 'react';
import { Icon } from '@/frontend/components/ui/icon';
import { daysUntil, followUpGroup } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord, UserStatus } from '@/shared/types/company';

interface KanbanColumn {
  id: 'not_applied' | 'applied' | 'in_progress' | 'accepted';
  title: string;
  targetStatus: UserStatus;
  countClass: string;
  titleClass: string;
  match: (record: CompanyRecord) => boolean;
}

const COLUMNS: readonly KanbanColumn[] = [
  {
    id: 'not_applied',
    title: 'ยังไม่สมัคร',
    targetStatus: null,
    countClass: 'bg-surface-subtle text-text-secondary',
    titleClass: 'text-text-secondary',
    match: (r) =>
      r.userStatus === null ||
      r.userStatus === 'ไม่มี' ||
      r.userStatus === 'เลยช่วง',
  },
  {
    id: 'applied',
    title: 'สมัครแล้ว รอติดต่อ',
    targetStatus: 'สมัครแล้ว รอการติดต่อ',
    countClass: 'bg-status-info-bg text-on-status-info-bg',
    titleClass: 'text-on-status-info-bg',
    match: (r) =>
      r.userStatus === 'สมัครแล้ว รอการติดต่อ' || r.userStatus === 'ติดต่อแล้ว',
  },
  {
    id: 'in_progress',
    title: 'กำลังดำเนินการ / สัมภาษณ์',
    targetStatus: 'กำลังดำเนินการ',
    countClass: 'bg-status-warning-bg text-on-status-warning-bg',
    titleClass: 'text-on-status-warning-bg',
    match: (r) => r.userStatus === 'กำลังดำเนินการ',
  },
  {
    id: 'accepted',
    title: 'รับแล้ว (Offers)',
    targetStatus: 'รับแล้ว',
    countClass: 'bg-status-success-bg text-on-status-success-bg',
    titleClass: 'text-on-status-success-bg',
    match: (r) => r.userStatus === 'รับแล้ว',
  },
];

function formatAllowanceShort(record: CompanyRecord): string | null {
  if (record.allowanceAmount !== null && record.allowanceAmount !== '') {
    const formatted = Number(record.allowanceAmount).toLocaleString('th-TH');
    return `${formatted} ฿${record.allowanceUnit ? `/${record.allowanceUnit}` : ''}`;
  }
  return record.allowance || null;
}

function getCardPosition(record: CompanyRecord): string {
  return (
    record.openPrograms[0] ||
    record.interestedPositions ||
    record.techRoles.slice(0, 2).join(' / ') ||
    record.business ||
    '—'
  );
}

export interface CompanyKanbanProps {
  records: CompanyRecord[];
  compareIds: string[];
  mutationsDisabled?: boolean;
  onOpen: (record: CompanyRecord) => void;
  onQuickStatus: (record: CompanyRecord, status: UserStatus) => Promise<void>;
  onToggleCompare?: (id: string) => void;
}

export function CompanyKanban({
  records,
  compareIds,
  mutationsDisabled = false,
  onOpen,
  onQuickStatus,
  onToggleCompare,
}: CompanyKanbanProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<KanbanColumn['id'] | null>(null);

  const rejected = records.filter((r) => r.userStatus === 'ไม่รับ');

  const handleDragStart = (event: DragEvent, id: string) => {
    setDraggingId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const handleDrop = async (event: DragEvent, column: KanbanColumn) => {
    event.preventDefault();
    setOverColumn(null);
    const id = event.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    if (!id || mutationsDisabled) return;
    const target = records.find((r) => r.id === id);
    if (!target || column.match(target)) return;
    await onQuickStatus(target, column.targetStatus);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((column) => {
          const items = records.filter(column.match);
          const isDropTarget = overColumn === column.id;
          return (
            <section
              key={column.id}
              aria-label={column.title}
              className={`rounded-[16px] bg-surface border p-3.5 flex flex-col gap-3 min-h-[280px] transition-colors duration-state-change ${
                isDropTarget ? 'border-accent bg-surface-subtle/40' : 'border-border'
              }`}
            >
              <header className="flex items-center justify-between gap-2 px-1">
                <h2
                  className={`font-label text-label-md font-semibold truncate ${column.titleClass}`}
                >
                  {column.title}
                </h2>
                <span
                  className={`inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full font-label text-label-sm tabular-nums shrink-0 ${column.countClass}`}
                >
                  {items.length}
                </span>
              </header>

              <div
                onDragOver={(e) => {
                  if (mutationsDisabled) return;
                  e.preventDefault();
                  setOverColumn(column.id);
                }}
                onDragLeave={() => setOverColumn(null)}
                onDrop={(e) => void handleDrop(e, column)}
                className="flex flex-col gap-2.5 flex-1 min-h-[180px]"
              >
                {items.map((record) => {
                  const allowance = formatAllowanceShort(record);
                  const compared = compareIds.includes(record.id);
                  const interviewDays =
                    record.interviewAt &&
                    (!record.interviewResult ||
                      record.interviewResult === 'รอสัมภาษณ์')
                      ? daysUntil(record.interviewAt)
                      : null;
                  const followGroup = followUpGroup(record);
                  const deadlineDays = daysUntil(record.applicationDeadline);

                  const highlighted =
                    compared ||
                    column.id === 'in_progress' ||
                    column.id === 'accepted' ||
                    followGroup === 'today' ||
                    followGroup === 'overdue';

                  return (
                    <div
                      key={record.id}
                      draggable={!mutationsDisabled}
                      onDragStart={(e) => handleDragStart(e, record.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setOverColumn(null);
                      }}
                      className={`rounded-[12px] bg-canvas/70 border p-3.5 flex flex-col gap-2 transition-colors duration-state-change ${
                        draggingId === record.id ? 'opacity-50' : ''
                      } ${
                        highlighted
                          ? 'border-accent/80 hover:border-accent'
                          : 'border-border hover:border-accent/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(record)}
                        className="text-left flex flex-col gap-0.5 cursor-pointer min-w-0"
                      >
                        <span className="font-body text-body-md font-semibold text-text-primary truncate">
                          {record.companyName}
                        </span>
                        <span className="font-label text-label-sm text-text-secondary truncate">
                          {getCardPosition(record)}
                        </span>
                      </button>

                      {/* Contextual milestone pill */}
                      {interviewDays !== null && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-status-warning-bg text-on-status-warning-bg font-label text-label-sm w-fit">
                          <Icon name="schedule" size={16} />
                          <span className="tabular-nums">
                            สัมภาษณ์ {formatThaiShortDate(record.interviewAt)}
                            {interviewDays === 0
                              ? ' · วันนี้'
                              : interviewDays > 0
                                ? ` · อีก ${interviewDays} วัน`
                                : ''}
                          </span>
                        </div>
                      )}
                      {record.offerDeadline && column.id === 'accepted' && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-status-success-bg text-on-status-success-bg font-label text-label-sm w-fit">
                          <Icon name="star" size={16} />
                          <span className="tabular-nums">
                            ตอบรับภายใน {formatThaiShortDate(record.offerDeadline)}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1 font-label text-label-sm tabular-nums">
                        <span
                          className={
                            allowance ? 'text-accent font-medium' : 'text-text-secondary'
                          }
                        >
                          {allowance || 'ไม่ระบุเบี้ยเลี้ยง'}
                        </span>

                        {onToggleCompare && compared ? (
                          <button
                            type="button"
                            onClick={() => onToggleCompare(record.id)}
                            className="text-accent font-medium cursor-pointer hover:underline"
                          >
                            ✓ เลือกเทียบ
                          </button>
                        ) : followGroup === 'today' ? (
                          <span className="text-on-status-warning-bg">
                            ติดตามวันนี้
                          </span>
                        ) : followGroup === 'overdue' ? (
                          <span className="text-on-status-error-bg">
                            เลยติดตาม
                          </span>
                        ) : record.applicationDeadline ? (
                          <span
                            className={
                              deadlineDays !== null && deadlineDays <= 7
                                ? 'text-on-status-error-bg'
                                : 'text-text-secondary'
                            }
                          >
                            ส่ง {formatThaiShortDate(record.applicationDeadline)}
                          </span>
                        ) : record.appliedAt ? (
                          <span className="text-text-secondary">
                            ส่งแล้ว {formatThaiShortDate(record.appliedAt)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}

                {items.length === 0 && (
                  <div className="py-8 px-3 rounded-[12px] border border-dashed border-border text-center font-label text-label-sm text-text-secondary">
                    ลากการ์ดมาวางที่นี่
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {rejected.length > 0 && (
        <section
          aria-label="ไม่รับ"
          className="rounded-[16px] bg-surface border border-border p-4 flex flex-col gap-3"
        >
          <header className="flex items-center gap-2">
            <h2 className="font-label text-label-md font-semibold text-on-status-error-bg">
              ไม่รับ / ปิดรายการ
            </h2>
            <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-status-error-bg text-on-status-error-bg font-label text-label-sm tabular-nums">
              {rejected.length}
            </span>
          </header>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {rejected.map((record) => (
              <button
                key={record.id}
                type="button"
                onClick={() => onOpen(record)}
                className="text-left rounded-[10px] border border-border bg-canvas/50 hover:border-accent/50 p-3 flex flex-col gap-0.5 cursor-pointer"
              >
                <span className="font-body text-body-md font-medium text-text-primary truncate">
                  {record.companyName}
                </span>
                <span className="font-label text-label-sm text-text-secondary truncate">
                  {getCardPosition(record)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
