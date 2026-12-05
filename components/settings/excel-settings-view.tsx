'use client';

import { useState } from 'react';
import {
  useTheme,
  type ThemePreference,
} from '@/components/providers/theme-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { useHydrated } from '@/hooks/use-hydrated';
import {
  formatThaiDateTime,
  formatThaiShortDate,
  formatThaiTime,
} from '@/lib/companies/format';
import type {
  CompanyInput,
  CompanyRecord,
  WorkbookSnapshot,
} from '@/types/company';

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

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'สว่าง' },
  { value: 'dark', label: 'มืด' },
  { value: 'system', label: 'ตามระบบ' },
];

export function ExcelSettingsView({
  sourceFileName,
  sourceType,
  sourceUrl,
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
  const [showFileInfo, setShowFileInfo] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [sourceError, setSourceError] = useState('');
  const [googleSetup, setGoogleSetup] = useState(false);
  const [sheetLink, setSheetLink] = useState('');
  const [googleKey, setGoogleKey] = useState('');
  const [serviceEmail, setServiceEmail] = useState('');
  const createExcel = async () => {
    setSwitching(true);
    setSourceError('');
    try {
      const response = await fetch('/api/excel/new', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'tech-intern-tracker' },
        body: '{}',
      });
      if (!response.ok) {
        const body = await response.json() as { error?: { message?: string } };
        throw new Error(body.error?.message || 'สร้างไฟล์ Excel ไม่สำเร็จ');
      }
      window.location.href = '/?tab=settings';
    } catch (error) {
      setSourceError(error instanceof Error ? error.message : 'สร้างไฟล์ Excel ไม่สำเร็จ');
      setSwitching(false);
    }
  };
  const connectGoogle = async () => {
    setSwitching(true);
    setSourceError('');
    try {
      const response = await fetch('/api/source/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'tech-intern-tracker' },
        body: JSON.stringify({ spreadsheet: sheetLink, credentials: googleKey }),
      });
      if (!response.ok) {
        const body = await response.json() as { error?: { message?: string } };
        throw new Error(body.error?.message || 'เชื่อมต่อไม่สำเร็จ');
      }
      window.location.reload();
    } catch (error) {
      setSourceError(error instanceof Error ? error.message : 'เชื่อมต่อไม่สำเร็จ');
      setSwitching(false);
    }
  };
  const switchSource = async (source: 'excel' | 'google') => {
    if (source === sourceType) return;
    setSwitching(true);
    setSourceError('');
    try {
      const response = await fetch('/api/source', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'tech-intern-tracker',
        },
        body: JSON.stringify({ source }),
      });
      if (!response.ok) {
        const body = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(body.error?.message || 'เปลี่ยนแหล่งข้อมูลไม่สำเร็จ');
      }
      window.location.reload();
    } catch (error) {
      setSourceError(
        error instanceof Error ? error.message : 'เปลี่ยนแหล่งข้อมูลไม่สำเร็จ',
      );
      setSwitching(false);
    }
  };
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

  const syncDateTime = hydrated ? formatThaiDateTime(lastSyncedAt) : '—';
  const syncTimeShort = hydrated ? formatThaiTime(lastSyncedAt) : '--:--';
  const backupDateTime =
    hydrated && lastBackupAt
      ? formatThaiDateTime(lastBackupAt)
      : 'พร้อมสำรองก่อนบันทึก';
  const backupTimeShort =
    hydrated && lastBackupAt ? formatThaiTime(lastBackupAt) : null;

  return (
    <div className="flex flex-col gap-6 lg:gap-8 max-w-[1000px]">
      {/* Page Header */}
      <header className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary">
          ข้อมูลและการตั้งค่า
        </h1>
        <p className="hidden lg:block font-body text-body-md text-text-secondary">
          เลือกแหล่งข้อมูล ซิงก์ข้อมูล และตั้งค่าธีม
        </p>
      </header>

      {/* File Locked / Sync Error Banner */}
      {(locked || syncStatus === 'error') && (
        <div
          role="alert"
          className="p-4 rounded-[12px] bg-status-error-bg border border-danger/30 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4"
        >
          <div className="flex items-start lg:items-center gap-2 lg:gap-3">
            <Icon
              name={locked ? 'lock' : 'error'}
              size={22}
              className="text-on-status-error-bg mt-0.5 lg:mt-0"
            />
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-on-status-error-bg">
                {locked ? 'ยังเขียนการเปลี่ยนแปลงไม่สำเร็จ' : 'ไม่สามารถอ่านข้อมูลล่าสุดได้'}
              </span>
              <span className="font-label text-label-sm lg:text-label-md text-on-status-error-bg/80">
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

      <Card as="section" padding="responsive" className="flex flex-col gap-3">
        <h2 className="font-title text-title-lg">แหล่งข้อมูล</h2>
        <p className="text-text-secondary text-sm">
          เลือกแหล่งข้อมูลที่ตั้งค่าแล้ว แต่ละแหล่งเก็บข้อมูลแยกกัน การสลับไม่ย้ายหรือรวมข้อมูล
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={sourceType === 'excel' ? 'primary' : 'secondary'}
            disabled={switching || busy}
            onClick={() => void switchSource('excel')}
          >
            Excel ในเครื่อง{sourceType === 'excel' ? ' · ใช้อยู่' : ''}
          </Button>
          <Button
            variant={sourceType === 'google' ? 'primary' : 'secondary'}
            disabled={switching || busy}
            onClick={() => void switchSource('google')}
          >
            Google Sheets{sourceType === 'google' ? ' · ใช้อยู่' : ''}
          </Button>
          <Button variant="secondary" disabled={switching || busy} onClick={() => setGoogleSetup(!googleSetup)}>
            ตั้งค่า Google Sheets
          </Button>
          <Button variant="secondary" icon="add" disabled={switching || busy} onClick={() => void createExcel()}>
            สร้างไฟล์ Excel ใหม่
          </Button>
        </div>
        <p className="text-sm text-text-secondary">สร้างไฟล์ Excel เปล่าและเริ่มใช้ไฟล์ใหม่ทันที ไฟล์เดิมยังอยู่ในเครื่อง</p>
        {googleSetup && (
          <div className="flex flex-col gap-3 rounded-[8px] border border-border p-4">
            <ol className="list-decimal list-inside text-sm text-text-secondary flex flex-col gap-1">
              <li>ดาวน์โหลด Excel แล้วอัปโหลดไปยัง Google Drive และบันทึกเป็น Google Sheets</li>
              <li>สร้าง service account และเปิด Google Sheets API ตาม <a className="text-accent underline" href="https://developers.google.com/workspace/guides/create-credentials" target="_blank" rel="noopener noreferrer">คู่มือ Google</a></li>
              <li>เลือกไฟล์ JSON ด้านล่าง แล้วแชร์ชีตให้อีเมล service account ด้วยสิทธิ์ Editor</li>
              <li>วางลิงก์ชีต แล้วกดเชื่อมต่อ</li>
            </ol>
            {sourceType === 'excel' && <a href="/api/excel" download className="text-accent underline">ดาวน์โหลด Excel เพื่อนำเข้า Google Sheets</a>}
            <label className="flex flex-col gap-1 text-sm">
              ลิงก์ Google Sheets หรือ Spreadsheet ID
              <input className="rounded border border-border bg-canvas p-2 text-text-primary" value={sheetLink} onChange={(event) => setSheetLink(event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              ไฟล์ service account JSON
              <input type="file" accept=".json,application/json" onChange={(event) => {
                const file = event.target.files?.[0];
                setGoogleKey('');
                setServiceEmail('');
                setSourceError('');
                if (file && file.size <= 100_000) void file.text().then((content) => {
                  try {
                    const key = JSON.parse(content) as { client_email?: unknown; private_key?: unknown } | null;
                    if (!key || typeof key.client_email !== 'string' || typeof key.private_key !== 'string') throw new Error();
                    setServiceEmail(key.client_email);
                    setGoogleKey(content);
                  } catch { setSourceError('ไฟล์นี้ไม่ใช่ service account JSON ที่ถูกต้อง'); }
                }).catch(() => setSourceError('อ่านไฟล์ JSON ไม่สำเร็จ'));
                else if (file) setSourceError('ไฟล์ JSON มีขนาดใหญ่เกินไป');
              }} />
            </label>
            {serviceEmail && <p className="text-sm text-text-secondary">แชร์ชีตให้: <strong className="text-text-primary break-all">{serviceEmail}</strong></p>}
            <Button variant="primary" disabled={switching || !sheetLink || !googleKey} onClick={() => void connectGoogle()}>เชื่อมต่อและใช้งาน</Button>
          </div>
        )}
        {sourceError && (
          <p role="alert" className="text-danger">
            {sourceError}
          </p>
        )}
        {switching && <p>กำลังตรวจและเปลี่ยนแหล่งข้อมูล...</p>}
      </Card>
      {sourceType === 'google' ? (
        <Card as="section" padding="responsive" className="flex flex-col gap-3">
          <h2 className="font-title text-title-lg">
            Google Sheets · {sourceFileName}
          </h2>
          <p className="text-text-secondary text-sm">
            ซิงก์ขณะเปิดเว็บทุก 30 วินาที และตรวจข้อมูลก่อนบันทึก Google Sheets
            รองรับการแก้ร่วมกัน แต่การแก้ในช่วงเวลาเดียวกันอาจเขียนทับกันได้
            ควรหลีกเลี่ยงการแก้เซลล์เดียวกันพร้อมกัน
          </p>
          <p className="text-text-secondary text-sm">
            ใช้ประวัติเวอร์ชันของ Google Sheets สำหรับกู้คืน แอปไม่ได้สำรองชีต Google
            ไว้ในเครื่องโดยอัตโนมัติ
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" disabled={syncing} onClick={onSync}>
              ซิงก์ตอนนี้
            </Button>
            {sourceUrl && (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-11 px-4 rounded-[8px] border border-border text-accent"
              >
                เปิด Google Sheets
              </a>
            )}
          </div>
        </Card>
      ) : (
        <>
          {/* Excel Sync & Backup Card */}
          <Card
            as="section"
            padding="responsive"
            className="flex flex-col gap-3 lg:gap-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-title-lg text-text-primary">
                  <span className="hidden lg:inline">การเชื่อมต่อไฟล์ Excel</span>
                  <span className="lg:hidden">ไฟล์ Excel ในเครื่อง</span>
                </h2>
                <p className="hidden lg:block font-body text-body-md text-text-secondary">
                  ระบบจะสำรองไฟล์ก่อนบันทึกทุกครั้งเพื่อป้องกันข้อมูลสูญหาย
                </p>
              </div>
              <div className="hidden lg:block">
                {conflict ? (
                  <Badge tone="warning">พบข้อมูลแก้ไขชนกัน 1 รายการ</Badge>
                ) : syncStatus === 'error' ? (
                  <Badge tone="error">ซิงก์มีปัญหา</Badge>
                ) : locked ? (
                  <Badge tone="error">ไฟล์ถูกล็อก</Badge>
                ) : (
                  <Badge tone="success">ซิงก์ปกติ</Badge>
                )}
              </div>
            </div>

            {/* Desktop 4-col Metadata Grid */}
            <div className="hidden lg:grid grid-cols-4 gap-4 p-4 rounded-[8px] bg-canvas border border-border">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="font-label text-label-sm text-text-secondary">
                  ไฟล์ในเครื่อง
                </span>
                <span
                  className="font-label text-label-lg text-text-primary truncate"
                  title={sourceFileName}
                >
                  {sourceFileName}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-text-secondary">
                  ซิงก์ล่าสุด
                </span>
                <span className="font-label text-label-lg text-text-primary tabular-nums">
                  {syncDateTime}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-text-secondary">
                  สถานะการสำรองไฟล์
                </span>
                <span className="font-label text-label-lg text-on-status-success-bg">
                  {lastBackupAt ? 'สำรองก่อนบันทึกแล้ว' : 'พร้อมสำรองอัตโนมัติ'}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-text-secondary">
                  เวลาสำรองล่าสุด
                </span>
                <span className="font-label text-label-lg text-text-primary tabular-nums">
                  {backupDateTime}
                </span>
              </div>
            </div>

            {/* Mobile Key-Value Box */}
            <div className="flex lg:hidden flex-col gap-2 p-3 rounded-[8px] bg-canvas border border-border">
              <div className="flex justify-between gap-2 font-label text-label-md">
                <span className="text-text-secondary shrink-0">ไฟล์</span>
                <span className="text-text-primary truncate">
                  {sourceFileName}
                </span>
              </div>
              <div className="flex justify-between gap-2 font-label text-label-md">
                <span className="text-text-secondary">ซิงก์ล่าสุด</span>
                <span className="text-text-primary tabular-nums">
                  {syncTimeShort}
                </span>
              </div>
              <div className="flex justify-between gap-2 font-label text-label-md">
                <span className="text-text-secondary">สำรองก่อนบันทึก</span>
                <span className="text-on-status-success-bg tabular-nums">
                  {backupTimeShort
                    ? `พร้อมใช้งาน (${backupTimeShort})`
                    : 'พร้อมใช้งาน'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-2">
              <Button
                variant="primary"
                size="md"
                disabled={syncing}
                onClick={onSync}
                className="w-full lg:w-auto"
              >
                <Icon
                  name="sync"
                  size={18}
                  className="hidden lg:inline-block"
                />
                <span>{syncing ? 'กำลังซิงก์...' : 'ซิงก์ตอนนี้'}</span>
              </Button>

              <div className="grid grid-cols-2 lg:flex gap-2">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setShowFileInfo((prev) => !prev)}
                  className="w-full lg:w-auto text-label-md lg:text-label-lg"
                >
                  <Icon
                    name="folder_open"
                    size={18}
                    className="hidden lg:inline-block"
                  />
                  <span>ตำแหน่งไฟล์</span>
                </Button>

                <a
                  href="/api/excel"
                  download
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-[8px] border border-border bg-surface text-text-primary hover:bg-surface-subtle font-label text-label-md lg:text-label-lg transition-colors duration-state-change"
                >
                  <Icon
                    name="download"
                    size={18}
                    className="hidden lg:inline-block"
                  />
                  <span>ดาวน์โหลด Excel</span>
                </a>
              </div>
            </div>

            {showFileInfo && (
              <div className="p-3 rounded-[8px] bg-canvas border border-border flex flex-col gap-1 font-label text-label-sm text-text-secondary">
                <span className="text-text-primary font-label text-label-md">
                  การเปลี่ยนตำแหน่งไฟล์ Excel ในเครื่อง
                </span>
                <span>
                  ค่าเริ่มต้นอยู่ที่ data/internships.xlsx หากต้องการใช้ไฟล์อื่น กำหนด{' '}
                  <code className="px-1 py-0.5 rounded bg-surface-subtle text-text-primary">
                    EXCEL_FILE_PATH
                  </code>{' '}
                  ในไฟล์{' '}
                  <code className="px-1 py-0.5 rounded bg-surface-subtle text-text-primary">
                    .env.local
                  </code>{' '}
                  หากต้องการเปลี่ยนไฟล์ ให้แก้ไข path แล้วรีสตาร์ทเซิร์ฟเวอร์ จากนั้นกด
                  “ซิงก์ตอนนี้”
                </span>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Conflict Resolution Card (shown when VERSION_CONFLICT occurs) */}
      {conflict && (
        <Card
          as="section"
          padding="responsive"
          className="flex flex-col gap-3 lg:gap-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 lg:gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-text-primary">
                <span className="hidden lg:inline">
                  จัดการข้อมูลที่แก้ไขชนกัน: {conflict.companyName}
                </span>
                <span className="lg:hidden">
                  ข้อมูลชนกัน: {conflict.companyName}
                </span>
              </h2>
              <p className="font-label text-label-md text-text-secondary">
                <span className="hidden lg:inline">
                  พบความต่างระหว่างข้อมูลในแอปกับแหล่งข้อมูล กรุณาเลือกค่าที่ต้องการเก็บ
                </span>
                <span className="lg:hidden">เลือกค่าที่ต้องการเก็บในแต่ละฟิลด์</span>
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
                    className="lg:p-4 lg:rounded-[8px] lg:border lg:border-border flex flex-col gap-2"
                  >
                    <span className="font-label text-label-md text-text-secondary">
                      ฟิลด์: {field.label}
                    </span>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 lg:gap-3">
                      <label
                        htmlFor={`conflict-${field.key}-app`}
                        aria-label={`เลือกค่าในแอปสำหรับ ${field.label}`}
                        className={`p-3 rounded-[8px] flex items-center justify-between gap-3 cursor-pointer transition-colors duration-state-change ${
                          appSelected
                            ? 'border-2 border-accent bg-surface-subtle/60'
                            : 'border border-border bg-canvas lg:bg-surface'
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
                        className={`p-3 rounded-[8px] flex items-center justify-between gap-3 cursor-pointer transition-colors duration-state-change ${
                          excelSelected
                            ? 'border-2 border-accent bg-surface-subtle/60'
                            : 'border border-border bg-canvas lg:bg-surface'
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

      {/* Theme Selector Card */}
      <Card
        as="section"
        padding="responsive"
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-title text-title-lg text-text-primary">
            <span className="hidden lg:inline">ธีมการแสดงผล</span>
            <span className="lg:hidden">ธีม</span>
          </h2>
          <p className="hidden lg:block font-body text-body-md text-text-secondary">
            เลือกโทนสีของหน้าจอให้เหมาะกับสภาพแสง
          </p>
        </div>

        <fieldset
          aria-label="เลือกธีม"
          className="grid grid-cols-3 lg:inline-flex p-1 rounded-[8px] bg-canvas border border-border gap-1 m-0"
        >
          <legend className="sr-only">เลือกธีม</legend>
          {THEME_OPTIONS.map((option) => {
            const active = hydrated
              ? preference === option.value
              : option.value === 'light';
            return (
              <label
                key={option.value}
                className={`min-h-11 px-4 rounded-[8px] font-label text-label-md inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer ${
                  active
                    ? 'bg-surface border border-border text-accent shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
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
                <span>{option.label}</span>
              </label>
            );
          })}
        </fieldset>
      </Card>
    </div>
  );
}
