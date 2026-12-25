'use client';

import { useEffect, useRef } from 'react';
import { Badge } from '@/frontend/components/ui/badge';
import { Button } from '@/frontend/components/ui/button';
import { CompanyAvatar } from '@/frontend/components/ui/company-avatar';
import { Icon } from '@/frontend/components/ui/icon';
import { useDocumentScrollLock } from '@/frontend/hooks/use-document-scroll-lock';
import { announcementWarnings, daysUntil } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';
import { StatusBadge, UserStatusBadge } from './status-badge';

export interface CompanyDetailModalProps {
  record: CompanyRecord;
  compared?: boolean;
  mutationsDisabled?: boolean;
  onToggleCompare?: (id: string) => void;
  onEdit: (record: CompanyRecord) => void;
  onDelete: (record: CompanyRecord) => void;
  onClose: () => void;
}

export function CompanyDetailModal({
  record,
  compared = false,
  mutationsDisabled = false,
  onToggleCompare,
  onEdit,
  onDelete,
  onClose,
}: CompanyDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useDocumentScrollLock(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    const returnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, []);

  const positionText =
    record.openPrograms[0] ||
    record.interestedPositions ||
    record.techRoles.join(' / ') ||
    record.business ||
    'ไม่ระบุตำแหน่ง';

  const allowanceHeadline =
    record.allowanceAmount !== null && record.allowanceAmount !== ''
      ? `${Number(record.allowanceAmount).toLocaleString('th-TH')} บาท${record.allowanceUnit ? `/${record.allowanceUnit}` : ''}`
      : record.allowance || 'ยังไม่ระบุ';

  const warnings = announcementWarnings(record);
  const interviewDays = record.interviewAt ? daysUntil(record.interviewAt) : null;
  const deadlineDays = record.applicationDeadline
    ? daysUntil(record.applicationDeadline)
    : null;

  const links = [
    { url: record.applicationUrl, label: record.applicationUrl || '' },
    { url: record.jobDescriptionUrl, label: 'เปิด Job Description' },
    { url: record.companyPageUrl, label: 'เปิดหน้าเพจบริษัท' },
    { url: record.companyWebsiteUrl, label: 'เปิดเว็บไซต์บริษัท' },
  ].filter(
    (item): item is { url: string; label: string } =>
      typeof item.url === 'string' && /^https?:\/\//i.test(item.url),
  );

  return (
    <dialog
      ref={dialogRef}
      className="stitch-dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-6">
        <button
          type="button"
          tabIndex={-1}
          aria-label="ปิดหน้าต่างรายละเอียด"
          onClick={onClose}
          className="motion-scrim fixed inset-0 bg-text-primary/25 dark:bg-canvas/75 cursor-default border-0 p-0"
        />

        <div className="relative z-10 animate-modal-enter w-full max-w-[780px] max-h-[90vh] rounded-[20px] bg-surface border border-border shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <header className="p-5 sm:p-7 border-b border-border flex flex-col gap-4 shrink-0">
            <div className="flex items-start justify-between gap-3">
              <Badge tone="info" className="uppercase tracking-wider text-[11px]">
                READ-ONLY VIEW MODE
              </Badge>
              <button
                type="button"
                aria-label="ปิด"
                onClick={onClose}
                className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] border border-border text-text-secondary hover:bg-surface-subtle hover:text-text-primary cursor-pointer shrink-0"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="flex items-center gap-4 min-w-0">
              <CompanyAvatar name={record.companyName} size="lg" />
              <div className="flex flex-col gap-0.5 min-w-0">
                <h1
                  id="detail-modal-title"
                  className="font-headline text-[22px] sm:text-[26px] leading-[30px] font-semibold text-text-primary truncate"
                >
                  {record.companyName}
                </h1>
                <p className="font-body text-body-md text-text-secondary truncate">
                  {positionText}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={record.announcementStatus} />
              <UserStatusBadge status={record.userStatus} />
              {onToggleCompare && (
                <button
                  type="button"
                  aria-pressed={compared}
                  onClick={() => onToggleCompare(record.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-sm cursor-pointer transition-colors duration-state-change border ${
                    compared
                      ? 'bg-accent text-on-accent border-accent'
                      : 'bg-surface-subtle text-text-secondary border-border hover:border-accent/60 hover:text-text-primary'
                  }`}
                >
                  <span>{compared ? '✓ เลือกเทียบอยู่' : '+ เพิ่มเข้าเทียบ'}</span>
                </button>
              )}
            </div>
          </header>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 flex flex-col gap-4">
            {/* 2-col Key Info Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-[12px] bg-canvas/60 border border-border p-4 flex flex-col gap-1">
                <span className="font-label text-label-sm text-text-secondary">
                  เบี้ยเลี้ยง & สวัสดิการ
                </span>
                <span className="font-title text-[18px] leading-[24px] font-semibold text-accent tabular-nums">
                  {allowanceHeadline}
                </span>
                {record.allowance && record.allowanceAmount !== null && (
                  <span className="font-label text-label-sm text-text-secondary">
                    {record.allowance}
                  </span>
                )}
              </div>

              <div className="rounded-[12px] bg-canvas/60 border border-border p-4 flex flex-col gap-1">
                <span className="font-label text-label-sm text-text-secondary">
                  รูปแบบทำงาน & ที่ตั้ง
                </span>
                <span className="font-title text-[18px] leading-[24px] font-semibold text-text-primary">
                  {record.workMode || 'ไม่ระบุรูปแบบ'}
                </span>
                <span className="font-label text-label-sm text-text-secondary">
                  {[record.thailandLocation, record.travelNotes]
                    .filter(Boolean)
                    .join(' · ') || 'ไม่ระบุสถานที่'}
                </span>
              </div>
            </div>

            {/* Highlighted Milestone Callout */}
            {record.interviewAt && (
              <div className="rounded-[12px] bg-status-warning-bg border border-on-status-warning-bg/25 p-4 flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-on-status-warning-bg inline-flex items-center gap-1.5">
                  <Icon name="schedule" size={16} />
                  <span>
                    นัดสัมภาษณ์
                    {record.interviewResult ? ` (${record.interviewResult})` : ''}
                    {interviewDays !== null && interviewDays >= 0
                      ? ` · อีก ${interviewDays} วัน`
                      : ''}
                  </span>
                </span>
                <span className="font-body text-body-md text-text-primary">
                  {formatThaiShortDate(record.interviewAt)}
                  {record.interviewDetails ? ` · ${record.interviewDetails}` : ''}
                </span>
              </div>
            )}

            {record.offerDeadline && (
              <div className="rounded-[12px] bg-status-success-bg border border-on-status-success-bg/25 p-4 flex flex-col gap-0.5">
                <span className="font-label text-label-sm font-semibold text-on-status-success-bg">
                  กำหนดตอบรับข้อเสนอ (Offer Deadline)
                </span>
                <span className="font-body text-body-md text-text-primary">
                  ภายใน {formatThaiShortDate(record.offerDeadline)}
                </span>
              </div>
            )}

            {warnings.length > 0 && (
              <div className="rounded-[12px] bg-status-warning-bg/70 border border-border px-4 py-3 font-label text-label-sm text-on-status-warning-bg">
                ควรตรวจประกาศ: {warnings.join(' · ')}
              </div>
            )}

            {/* Schedule & Links */}
            <div className="flex flex-col gap-1.5">
              <h2 className="font-label text-label-sm text-text-secondary">
                กำหนดการ & ลิงก์สมัครงาน (อ่านอย่างเดียว)
              </h2>
              <div className="rounded-[12px] bg-canvas/60 border border-border p-4 flex flex-col gap-2">
                <p className="font-body text-body-md text-text-primary tabular-nums">
                  ช่วงฝึกงาน: {record.internshipPeriod || 'ไม่ระบุ'} · กำหนดส่ง:{' '}
                  {record.applicationDeadline
                    ? `${formatThaiShortDate(record.applicationDeadline)}${deadlineDays !== null && deadlineDays >= 0 ? ` (อีก ${deadlineDays} วัน)` : ''}`
                    : 'ไม่ระบุ'}
                </p>
                {record.nextAction && (
                  <p className="font-label text-label-md text-text-secondary">
                    งานถัดไป: {record.nextAction}
                  </p>
                )}
                {links.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
                    {links.map((item) => (
                      <a
                        key={item.url}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-label text-label-sm text-accent hover:underline break-all"
                      >
                        <Icon name="open_in_new" size={16} />
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </div>
                )}
                {(record.phone || record.email) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-label text-label-sm text-text-secondary">
                    {record.phone && <span>โทร: {record.phone}</span>}
                    {record.email && <span>อีเมล: {record.email}</span>}
                  </div>
                )}
              </div>
            </div>

            {/* Personal Notes */}
            <div className="flex flex-col gap-1.5">
              <h2 className="font-label text-label-sm text-text-secondary">
                หมายเหตุส่วนตัว (Personal Notes)
              </h2>
              <div className="rounded-[12px] bg-canvas/60 border border-border p-4">
                <p className="font-body text-body-md text-text-primary whitespace-pre-wrap break-words">
                  {record.personalNotes || 'ยังไม่มีหมายเหตุส่วนตัว'}
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className="p-5 sm:px-7 sm:py-5 border-t border-border bg-surface flex items-center justify-between gap-3 shrink-0">
            <Button
              variant="danger-icon"
              size="sm"
              icon="delete"
              disabled={mutationsDisabled}
              onClick={() => onDelete(record)}
              className="px-3.5 bg-status-error-bg/60 border-danger/30 text-on-status-error-bg hover:bg-status-error-bg"
            >
              ลบ
            </Button>

            <div className="flex items-center gap-2.5">
              <Button variant="secondary" size="md" onClick={onClose}>
                ปิด
              </Button>
              <Button
                variant="primary"
                size="md"
                icon="edit"
                disabled={mutationsDisabled}
                onClick={() => onEdit(record)}
              >
                แก้ไขข้อมูล
              </Button>
            </div>
          </footer>
        </div>
      </div>
    </dialog>
  );
}
