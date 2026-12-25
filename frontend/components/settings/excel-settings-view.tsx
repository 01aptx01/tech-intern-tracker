'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  useTheme,
  type ThemePreference,
} from '@/frontend/components/providers/theme-provider';
import { Badge } from '@/frontend/components/ui/badge';
import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';
import { useHydrated } from '@/frontend/hooks/use-hydrated';
import {
  formatThaiDateTime,
  formatThaiShortDate,
  formatThaiTime,
} from '@/frontend/companies/format';
import type {
  CompanyInput,
  CompanyRecord,
  WorkbookSnapshot,
} from '@/shared/types/company';

export interface ConflictState {
  recordId: string | null;
  companyName: string;
  draft: CompanyInput;
  latestRecord: CompanyRecord | null;
}

export interface ExcelSettingsViewProps {
  sourceFileName: string;
  sourceType: 'excel' | 'google';
  sourceUrl?: string;
  recordCount?: number;
  records?: CompanyRecord[];
  lastSyncedAt: string;
  lastBackupAt: string | null;
  syncStatus: WorkbookSnapshot['syncStatus'];
  locked: boolean;
  errorMessage?: string;
  busy: boolean;
  syncing: boolean;
  conflict: ConflictState | null;
  onSync: () => void;
  onRetryLock: () => void;
  onResolveConflict: (merged: CompanyInput) => Promise<void>;
  onDismissConflict: () => void;
}

type DiffField = {
  key: keyof CompanyInput;
  label: string;
  appValue: unknown;
  excelValue: unknown;
  appDisplay: string;
  excelDisplay: string;
};

const FIELD_LABELS: Record<keyof CompanyInput, string> = {
  companyName: 'ชื่อบริษัท',
  openPrograms: 'ตำแหน่ง / โครงการ',
  techRoles: 'สายงาน',
  announcementStatus: 'สถานะประกาศ',
  applicationDeadline: 'กำหนดส่งใบสมัคร',
  userStatus: 'สถานะสมัคร',
  contactedAt: 'วันที่ติดต่อ',
  followUpAt: 'วันที่ติดตาม',
  personalNotes: 'หมายเหตุ',
  appliedAt: 'วันที่ส่งใบสมัคร',
  interviewAt: 'วันที่สัมภาษณ์',
  interviewResult: 'ผลสัมภาษณ์',
  interviewDetails: 'รายละเอียดสัมภาษณ์',
  offerDeadline: 'วันหมดเขตตอบรับ',
  nextAction: 'งานถัดไป',
  thailandLocation: 'ที่ตั้ง',
  workMode: 'รูปแบบทำงาน',
  fullCompanyName: 'ชื่อเต็ม',
  business: 'ธุรกิจ',
  contact: 'ข้อมูลติดต่อ',
  applicationUrl: 'ลิงก์สมัคร',
  applicationWindow: 'ช่วงเปิดรับ',
  internshipPeriod: 'ช่วงฝึกงาน',
  programTypes: 'ประเภทโปรแกรม',
  qualificationsNotes: 'คุณสมบัติ / หมายเหตุประกาศ',
  primarySourceUrl: 'แหล่งอ้างอิงหลัก',
  secondarySourceUrl: 'แหล่งอ้างอิงเสริม',
  verifiedAt: 'วันที่ตรวจข้อมูล',
  evidenceLevel: 'ระดับหลักฐาน',
  interestedPositions: 'ตำแหน่งที่สนใจ',
  appliedPositions: 'ตำแหน่งที่สมัคร',
  travelNotes: 'การเดินทาง / ความปลอดภัย',
  allowance: 'เบี้ยเลี้ยง / สวัสดิการ',
  allowanceAmount: 'จำนวนเบี้ยเลี้ยง',
  allowanceUnit: 'หน่วยเบี้ยเลี้ยง',
  jobDescriptionUrl: 'ลิงก์รายละเอียดงาน',
  companyPageUrl: 'หน้าเพจ',
  companyWebsiteUrl: 'เว็บไซต์',
  phone: 'เบอร์โทร',
  email: 'อีเมล',
};

const DATE_KEYS = new Set<keyof CompanyInput>([
  'applicationDeadline',
  'contactedAt',
  'followUpAt',
  'appliedAt',
  'interviewAt',
  'offerDeadline',
  'verifiedAt',
]);

function formatDiffValue(key: keyof CompanyInput, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  if (typeof value === 'string' && DATE_KEYS.has(key)) {
    return formatThaiShortDate(value);
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  return '—';
}

export function computeDiffFields(conflict: ConflictState): DiffField[] {
  const latest = conflict.latestRecord;
  if (!latest) return [];
  const keys = Object.keys(FIELD_LABELS) as (keyof CompanyInput)[];
  const diffs: DiffField[] = [];

  for (const key of keys) {
    const appVal = conflict.draft[key];
    const excelVal = latest[key];
    if (JSON.stringify(appVal) !== JSON.stringify(excelVal)) {
      diffs.push({
        key,
        label: FIELD_LABELS[key] ?? key,
        appValue: appVal,
        excelValue: excelVal,
        appDisplay: formatDiffValue(key, appVal),
        excelDisplay: formatDiffValue(key, excelVal),
      });
    }
  }
  return diffs;
}

export function escapeCsvCell(
  value: string | number | boolean | string[] | null | undefined,
): string {
  const raw =
    value === null || value === undefined
      ? ''
      : Array.isArray(value)
        ? value.join('; ')
        : String(value);
  const safe = /^[\t\r ]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function sanitizeCsvFileName(fileName: string): string {
  const base = fileName
    .replace(/\.xlsx$/i, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[/\\:*?"<>|\x00-\x1f]/g, '_')
    .trim();
  return `${base || 'internships'}.csv`;
}

function downloadRecordsCsv(records: CompanyRecord[], fileName: string) {
  const headers: (keyof CompanyRecord)[] = [
    'companyName',
    'openPrograms',
    'techRoles',
    'announcementStatus',
    'userStatus',
    'allowanceAmount',
    'allowanceUnit',
    'workMode',
    'thailandLocation',
    'applicationDeadline',
    'interviewAt',
    'offerDeadline',
    'followUpAt',
    'nextAction',
    'applicationUrl',
    'personalNotes',
  ];
  const rows = [
    headers.join(','),
    ...records.map((r) => headers.map((h) => escapeCsvCell(r[h])).join(',')),
  ];
  const blob = new Blob([`\uFEFF${rows.join('\n')}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = sanitizeCsvFileName(fileName);
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const THEME_CARDS: readonly {
  value: ThemePreference;
  title: string;
  description: string;
}[] = [
  {
    value: 'dark',
    title: 'ธีมมืด (Dark Mode)',
    description: 'Deep Pine Slate (#101514 / #86D9C5)',
  },
  {
    value: 'light',
    title: 'ธีมสว่าง (Light Mode)',
    description: 'Crisp Sage Paper (#F7F8F7 / #146356)',
  },
  {
    value: 'system',
    title: 'ตามระบบ (System)',
    description: 'สลับอัตโนมัติตามการตั้งค่าอุปกรณ์',
  },
];

export function ExcelSettingsView({
  sourceFileName,
  sourceType,
  sourceUrl,
  recordCount,
  records = [],
  lastSyncedAt,
  lastBackupAt,
  syncStatus,
  locked,
  errorMessage,
  busy,
  syncing,
  conflict,
  onSync,
  onRetryLock,
  onResolveConflict,
  onDismissConflict,
}: ExcelSettingsViewProps) {
  const { preference, setPreference } = useTheme();
  const hydrated = useHydrated();
  const [choices, setChoices] = useState<Record<string, 'app' | 'excel'>>({});

  const diffFields = conflict ? computeDiffFields(conflict) : [];
  const getChoice = (key: string): 'app' | 'excel' => choices[key] ?? 'app';

  const handleConfirmConflict = async () => {
    if (!conflict) return;
    const base: CompanyInput = { ...conflict.draft };
    for (const field of diffFields) {
      if (getChoice(field.key) === 'excel') {
        (base as Record<string, unknown>)[field.key] = field.excelValue;
      }
    }
    await onResolveConflict(base);
    setChoices({});
  };

  const syncTimeShort = hydrated ? formatThaiTime(lastSyncedAt) : '--:--';
  const syncDateTime = hydrated ? formatThaiDateTime(lastSyncedAt) : '—';
  const backupDateTime =
    hydrated && lastBackupAt ? formatThaiDateTime(lastBackupAt) : null;

  return (
    <div className="flex flex-col gap-6 max-w-[1000px]">
      {/* Page Header matching R6 */}
      <header className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary">
          การตั้งค่าและแหล่งข้อมูล
        </h1>
        <p className="font-body text-body-md text-text-secondary">
          จัดการไฟล์ Excel / Google Sheets, ส่งออกข้อมูล CSV และเลือกธีมการแสดงผล
        </p>
      </header>

      {/* File Locked / Sync Error Banner */}
      {(locked || syncStatus === 'error') && (
        <div
          role="alert"
          className="p-4 rounded-[14px] bg-status-error-bg border border-danger/30 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
        >
          <div className="flex items-start lg:items-center gap-3">
            <Icon
              name={locked ? 'lock' : 'error'}
              size={22}
              className="text-on-status-error-bg mt-0.5 lg:mt-0"
            />
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-on-status-error-bg">
                {locked
                  ? 'ยังเขียนการเปลี่ยนแปลงไม่สำเร็จ'
                  : 'ไม่สามารถอ่านข้อมูลล่าสุดได้'}
              </span>
              <span className="font-label text-label-sm text-on-status-error-bg/85">
                {locked
                  ? 'ไฟล์ถูกเปิดใช้งานอยู่ในโปรแกรมอื่น กรุณาปิดไฟล์แล้วลองใหม่อีกครั้ง'
                  : errorMessage ||
                    'ตรวจสอบว่าไฟล์ยังอยู่ในตำแหน่งเดิมและไม่ได้เสียหาย แล้วลองอีกครั้ง'}
              </span>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            icon="refresh"
            disabled={busy || syncing}
            onClick={locked ? onRetryLock : onSync}
            className="w-full lg:w-auto shrink-0"
          >
            ลองอีกครั้ง
          </Button>
        </div>
      )}

      {/* Connected Source Card (matching R6) */}
      <Card as="section" padding="responsive" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h2 className="font-title text-title-lg text-text-primary">
              {sourceType === 'google'
                ? 'แหล่งข้อมูลที่เชื่อมต่อ (Google Sheets)'
                : 'แหล่งข้อมูลที่เชื่อมต่อ (Excel Workbook)'}
            </h2>
            <p className="font-label text-label-md text-text-secondary break-all">
              {sourceFileName} ·{' '}
              {sourceType === 'google'
                ? 'ซิงก์อัตโนมัติทุก 30 วินาที'
                : 'ซิงก์อัตโนมัติเรียลไทม์'}
            </p>
          </div>

          {conflict ? (
            <Badge tone="warning">พบข้อมูลชนกัน 1 รายการ</Badge>
          ) : syncStatus === 'error' ? (
            <Badge tone="error">● ซิงก์มีปัญหา</Badge>
          ) : locked ? (
            <Badge tone="error">● ไฟล์ถูกล็อก</Badge>
          ) : (
            <Badge tone="success">● ซิงก์ปกติ</Badge>
          )}
        </div>

        <div className="h-px bg-border" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary tabular-nums">
              ซิงก์ล่าสุด {syncTimeShort} น.
              {typeof recordCount === 'number'
                ? ` · ${recordCount} บริษัท`
                : ''}
              {sourceType === 'excel'
                ? backupDateTime
                  ? ` · สำรองล่าสุด ${backupDateTime}`
                  : ' · สำรองไฟล์อัตโนมัติก่อนบันทึก'
                : ' · ใช้ประวัติเวอร์ชันของ Google Sheets'}
            </span>
            <span className="font-label text-label-sm text-text-secondary/80 tabular-nums">
              อัปเดตล่าสุด: {syncDateTime}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="md"
              icon="sync"
              disabled={syncing}
              onClick={onSync}
            >
              {syncing ? 'กำลังซิงก์...' : 'ซิงก์ตอนนี้'}
            </Button>

            {sourceType === 'excel' ? (
              <a
                href="/api/excel"
                download
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-[10px] border border-border bg-canvas/50 text-text-primary hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
              >
                <Icon name="download" size={18} />
                <span>Export .xlsx</span>
              </a>
            ) : (
              sourceUrl && (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-[10px] border border-border bg-canvas/50 text-accent hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                >
                  <Icon name="open_in_new" size={18} />
                  <span>เปิด Google Sheets</span>
                </a>
              )
            )}

            {records.length > 0 && (
              <Button
                variant="secondary"
                size="md"
                icon="download"
                onClick={() => downloadRecordsCsv(records, sourceFileName)}
                className="bg-canvas/50"
              >
                Export .csv
              </Button>
            )}

            <Link
              href="/?setup=1"
              className="inline-flex items-center justify-center min-h-11 px-4 rounded-[10px] border border-border text-text-secondary hover:text-text-primary hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
            >
              เปลี่ยนแหล่งข้อมูล
            </Link>
          </div>
        </div>
      </Card>

      {/* Conflict Resolution Card (shown when VERSION_CONFLICT occurs) */}
      {conflict && (
        <Card
          as="section"
          padding="responsive"
          highlighted
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-text-primary">
                จัดการข้อมูลที่แก้ไขชนกัน: {conflict.companyName}
              </h2>
              <p className="font-label text-label-md text-text-secondary">
                พบความต่างระหว่างข้อมูลในแอปกับแหล่งข้อมูล กรุณาเลือกค่าที่ต้องการเก็บ
              </p>
            </div>

            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="md" onClick={onDismissConflict}>
                ยกเลิก
              </Button>
              <Button
                variant="primary"
                size="md"
                disabled={busy}
                onClick={() => void handleConfirmConflict()}
              >
                ยืนยันค่าที่เลือก
              </Button>
            </div>
          </div>

          {diffFields.length > 0 ? (
            <div className="flex flex-col gap-3">
              {diffFields.map((field) => {
                const choice = getChoice(field.key);
                const appSelected = choice === 'app';
                const excelSelected = choice === 'excel';

                return (
                  <div
                    key={field.key}
                    className="p-4 rounded-[12px] border border-border flex flex-col gap-2"
                  >
                    <span className="font-label text-label-md text-text-secondary">
                      ฟิลด์: {field.label}
                    </span>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <label
                        htmlFor={`conflict-${field.key}-app`}
                        aria-label={`เลือกค่าในแอปสำหรับ ${field.label}`}
                        className={`p-3 rounded-[10px] flex items-center justify-between gap-3 cursor-pointer transition-colors duration-state-change ${
                          appSelected
                            ? 'border-2 border-accent bg-surface-subtle/60'
                            : 'border border-border bg-canvas'
                        }`}
                      >
                        <div className="flex flex-col min-w-0">
                          <span
                            className={`font-label text-label-sm ${
                              appSelected
                                ? 'text-accent'
                                : 'text-text-secondary'
                            }`}
                          >
                            ค่าในแอป
                          </span>
                          <span className="font-body text-body-md font-medium text-text-primary truncate tabular-nums">
                            {field.appDisplay}
                          </span>
                        </div>
                        <input
                          id={`conflict-${field.key}-app`}
                          type="radio"
                          name={`conflict_${field.key}`}
                          checked={appSelected}
                          onChange={() =>
                            setChoices((prev) => ({
                              ...prev,
                              [field.key]: 'app',
                            }))
                          }
                          className="stitch-radio"
                        />
                      </label>

                      <label
                        htmlFor={`conflict-${field.key}-excel`}
                        aria-label={`เลือกค่าในแหล่งข้อมูลสำหรับ ${field.label}`}
                        className={`p-3 rounded-[10px] flex items-center justify-between gap-3 cursor-pointer transition-colors duration-state-change ${
                          excelSelected
                            ? 'border-2 border-accent bg-surface-subtle/60'
                            : 'border border-border bg-canvas'
                        }`}
                      >
                        <div className="flex flex-col min-w-0">
                          <span
                            className={`font-label text-label-sm ${
                              excelSelected
                                ? 'text-accent'
                                : 'text-text-secondary'
                            }`}
                          >
                            ค่าในแหล่งข้อมูล
                          </span>
                          <span className="font-body text-body-md font-medium text-text-primary truncate tabular-nums">
                            {field.excelDisplay}
                          </span>
                        </div>
                        <input
                          id={`conflict-${field.key}-excel`}
                          type="radio"
                          name={`conflict_${field.key}`}
                          checked={excelSelected}
                          onChange={() =>
                            setChoices((prev) => ({
                              ...prev,
                              [field.key]: 'excel',
                            }))
                          }
                          className="stitch-radio"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="font-body text-body-md text-text-secondary">
              แหล่งข้อมูลถูกอัปเดตจากภายนอก กด “ยืนยันค่าที่เลือก”
              เพื่อบันทึกข้อมูลที่คุณกรอกลงรุ่นล่าสุด หรือ “ยกเลิก” เพื่อใช้ข้อมูลจากแหล่งข้อมูล
            </p>
          )}

          <div className="flex lg:hidden flex-col gap-2 pt-1">
            <Button
              variant="primary"
              size="md"
              disabled={busy}
              onClick={() => void handleConfirmConflict()}
              className="w-full"
            >
              ยืนยันค่าที่เลือก
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={onDismissConflict}
              className="w-full"
            >
              ยกเลิก
            </Button>
          </div>
        </Card>
      )}

      {/* Theme Selector Cards matching R6 / R6B */}
      <Card as="section" padding="responsive" className="flex flex-col gap-4">
        <h2 className="font-title text-title-lg text-text-primary">
          ธีมการแสดงผล{' '}
          <span className="font-label text-label-md text-text-secondary font-normal">
            (คลิกเพื่อสลับธีมทันที)
          </span>
        </h2>

        <fieldset
          aria-label="เลือกธีม"
          className="grid grid-cols-1 md:grid-cols-3 gap-3.5 m-0 p-0 border-0"
        >
          <legend className="sr-only">เลือกธีม</legend>
          {THEME_CARDS.map((option) => {
            const active = hydrated
              ? preference === option.value
              : option.value === 'light';
            return (
              <label
                key={option.value}
                className={`p-4 rounded-[12px] border flex flex-col gap-1.5 cursor-pointer transition-colors duration-state-change ${
                  active
                    ? 'border-accent bg-surface-subtle/50'
                    : 'border-border bg-canvas/40 hover:border-accent/60'
                }`}
              >
                <input
                  type="radio"
                  name="theme-preference"
                  value={option.value}
                  checked={active}
                  onChange={() => setPreference(option.value)}
                  className="sr-only"
                />
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-full border ${
                      active
                        ? 'bg-accent border-accent'
                        : 'border-text-secondary bg-transparent'
                    }`}
                  />
                  <span
                    className={`font-label text-label-lg ${
                      active ? 'text-accent' : 'text-text-primary'
                    }`}
                  >
                    {option.title}
                    {active ? ' — ใช้งานอยู่' : ''}
                  </span>
                </div>
                <span className="font-label text-label-sm text-text-secondary pl-4.5">
                  {option.description}
                </span>
              </label>
            );
          })}
        </fieldset>
      </Card>
    </div>
  );
}
