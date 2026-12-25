import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import {
  useTheme,
  type ThemePreference,
} from '@/frontend/components/providers/theme-provider';
import { escapeCsvCell } from '@/frontend/components/settings/excel-settings-view';
import { Badge } from '@/frontend/components/ui/badge';
import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { TextInput } from '@/frontend/components/ui/input';
import { useHydrated } from '@/frontend/hooks/use-hydrated';
import type { CompaniesClient } from '@/frontend/api/companies';
import { companiesKey } from '@/frontend/hooks/use-companies';
import type { CompanyRecord } from '@/shared/types/company';
import {
  browserCompanies,
  createBackup,
  importCompanies,
  readBackup,
} from './companies';
import { downloadFile } from './download';
import { localTrackerId } from './account';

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

function sanitizeCsvFileName(fileName: string): string {
  const base = fileName
    .replace(/\.xlsx$/i, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[/\\:*?"<>|\x00-\x1f]/g, '_')
    .trim();
  return `${base || 'intern-tracker'}.csv`;
}

interface CloudSettings {
  client: CompaniesClient;
  importRecords: (
    records: CompanyRecord[],
    browserId?: string,
  ) => ReturnType<typeof importCompanies>;
  hasBrowserRecords: boolean;
  onBrowserImported: () => void;
}

export function TrackerSettings({ cloud }: { cloud?: CloudSettings }) {
  const client = cloud?.client ?? browserCompanies;
  const queryClient = useQueryClient();
  const { preference, setPreference } = useTheme();
  const hydrated = useHydrated();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState<'file' | 'sheet' | 'browser'>();
  const [showSheetForm, setShowSheetForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function downloadBackup() {
    setError('');
    try {
      downloadFile(
        new Blob([await createBackup(client)], { type: 'application/json' }),
        `intern-tracker-${new Date().toLocaleDateString('sv-SE')}.json`,
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : 'ดาวน์โหลดไม่สำเร็จ');
    }
  }

  async function downloadExcel() {
    setBusy(true);
    setError('');
    try {
      const { data } = await client.fetchCompanies();
      const { createWorkbook } = await import('./workbook-download');
      downloadFile(
        await createWorkbook(data.records),
        data.sourceFileName ?? 'intern-tracker.xlsx',
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'ดาวน์โหลด Excel ไม่สำเร็จ',
      );
    } finally {
      setBusy(false);
    }
  }

  async function downloadCsv() {
    setBusy(true);
    setError('');
    try {
      const { data } = await client.fetchCompanies();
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
        ...data.records.map((r) =>
          headers.map((h) => escapeCsvCell(r[h])).join(','),
        ),
      ];
      downloadFile(
        new Blob([`\uFEFF${rows.join('\n')}`], {
          type: 'text/csv;charset=utf-8',
        }),
        sanitizeCsvFileName(data.sourceFileName ?? 'intern-tracker.xlsx'),
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'ดาวน์โหลด CSV ไม่สำเร็จ',
      );
    } finally {
      setBusy(false);
    }
  }

  async function importRecords(
    source: 'file' | 'sheet' | 'browser',
    readRecords: () => Promise<CompanyRecord[]>,
  ) {
    setImporting(source);
    setNotice('');
    setError('');
    try {
      const records = await readRecords();
      const { added, skipped } = cloud
        ? await cloud.importRecords(
            records,
            source === 'browser' ? localTrackerId() : undefined,
          )
        : await importCompanies(records);
      await queryClient.invalidateQueries({ queryKey: companiesKey });
      if (source === 'browser') cloud?.onBrowserImported();
      setNotice(
        `นำเข้าแล้ว ${added} รายการ${skipped ? ` · ข้ามชื่อบริษัทที่ซ้ำ ${skipped} รายการ` : ''}`,
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : 'นำเข้าไม่สำเร็จ');
    } finally {
      setImporting(undefined);
    }
  }

  function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    void importRecords('file', async () => {
      if (file.size > 20 * 1024 * 1024)
        throw new Error('เลือกไฟล์ขนาดไม่เกิน 20 MB');
      return file.name.toLowerCase().endsWith('.xlsx')
        ? (await import('./import-workbook')).importWorkbook(file)
        : readBackup(await file.text());
    });
  }

  function importSheet(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const link = String(new FormData(event.currentTarget).get('sheet'));
    void importRecords('sheet', async () => {
      const { importGoogleSheet } = await import('./google-sheets');
      return importGoogleSheet(link);
    });
  }

  return (
    <div className="flex flex-col gap-6 max-w-[1000px]">
      {/* Page Header matching R6 */}
      <header className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary">
          การตั้งค่าและแหล่งข้อมูล
        </h1>
        <p className="font-body text-body-md text-text-secondary">
          จัดการข้อมูลในบัญชี / เบราว์เซอร์, ส่งออกข้อมูล และเลือกธีมการแสดงผล
        </p>
      </header>

      {/* Connected Source / Storage Card */}
      <Card padding="responsive" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h2 className="font-title text-title-lg text-text-primary">
              {cloud ? 'ข้อมูลในบัญชี (Cloud Sync)' : 'ข้อมูลในเบราว์เซอร์'}
            </h2>
            <p className="font-label text-label-md text-text-secondary">
              {cloud
                ? 'เปิดเว็บด้วยบัญชี ChatGPT เดียวกันบนเครื่องอื่นเพื่อใช้ข้อมูลชุดนี้'
                : 'ข้อมูลการสมัครเก็บในเบราว์เซอร์นี้ เข้าสู่ระบบเพื่อย้ายข้อมูลไปใช้ข้ามเครื่อง'}
            </p>
          </div>
          <Badge tone={cloud ? 'success' : 'neutral'}>
            {cloud ? '● ซิงก์บัญชี ChatGPT' : '● เก็บในเบราว์เซอร์'}
          </Badge>
        </div>

        <div className="h-px bg-border" />

        {cloud?.hasBrowserRecords && (
          <div
            id="browser-import"
            className="flex flex-col items-start gap-2.5 rounded-[12px] border border-accent/40 bg-surface-subtle/60 p-4"
          >
            <p className="font-label text-label-md text-text-primary">
              คัดลอกรายการจากเบราว์เซอร์นี้เข้าบัญชีที่กำลังใช้อยู่ ระบบจะข้ามชื่อบริษัทที่ซ้ำ
            </p>
            <Button
              variant="secondary"
              icon="cloud_upload"
              disabled={busy || Boolean(importing)}
              onClick={() =>
                void importRecords(
                  'browser',
                  async () =>
                    (await browserCompanies.fetchCompanies()).data.records,
                )
              }
            >
              {importing === 'browser'
                ? 'กำลังย้ายข้อมูล…'
                : 'ย้ายข้อมูลจากเบราว์เซอร์นี้'}
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <Button
            icon="download"
            disabled={busy || Boolean(importing)}
            onClick={() => void downloadExcel()}
          >
            {busy ? 'กำลังสร้างไฟล์…' : 'Export .xlsx'}
          </Button>
          <Button
            variant="secondary"
            icon="download"
            disabled={busy || Boolean(importing)}
            onClick={() => void downloadCsv()}
            className="bg-canvas/50"
          >
            Export .csv
          </Button>
          <Button
            variant="secondary"
            icon="download"
            onClick={() => void downloadBackup()}
            className="bg-canvas/50"
          >
            ดาวน์โหลดไฟล์สำรอง
          </Button>
          <Button
            variant="secondary"
            icon="upload"
            disabled={busy || Boolean(importing)}
            onClick={() => fileInput.current?.click()}
            className="bg-canvas/50"
          >
            {importing === 'file' ? 'กำลังนำเข้า…' : 'นำเข้าไฟล์'}
          </Button>
          <Button
            variant="secondary"
            icon="table_chart"
            aria-expanded={showSheetForm}
            aria-controls="settings-sheet-import"
            disabled={busy || Boolean(importing)}
            onClick={() => setShowSheetForm((visible) => !visible)}
            className="bg-canvas/50"
          >
            นำเข้าจาก Google Sheets
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,.xlsx"
            onChange={importFile}
            hidden
          />
        </div>

        <p className="font-label text-label-sm text-text-secondary">
          รองรับไฟล์สำรอง JSON และไฟล์ Excel ของ Tracker (.xlsx)
          ระบบจะข้ามชื่อบริษัทที่มีอยู่แล้ว
        </p>

        <div id="settings-sheet-import" hidden={!showSheetForm}>
          <form
            onSubmit={importSheet}
            className="flex max-w-xl flex-col items-start gap-3 rounded-[12px] border border-border bg-canvas/40 p-4"
          >
            <label
              htmlFor="settings-sheet-link"
              className="font-label text-label-lg text-text-primary"
            >
              ลิงก์ Google Sheets
            </label>
            <TextInput
              id="settings-sheet-link"
              name="sheet"
              type="url"
              placeholder="https://docs.google.com/spreadsheets/…"
              aria-describedby="settings-sheet-hint"
              required
              disabled={busy || Boolean(importing)}
            />
            <p
              id="settings-sheet-hint"
              className="font-label text-label-sm text-text-secondary"
            >
              ใช้ลิงก์ชีตของ Tracker ที่เปิดอ่านและดาวน์โหลดได้
              ระบบจะคัดลอกเฉพาะบริษัทที่ยังไม่มี
            </p>
            <Button type="submit" disabled={busy || Boolean(importing)}>
              {importing === 'sheet' ? 'กำลังนำเข้า…' : 'นำเข้าจากลิงก์'}
            </Button>
          </form>
        </div>

        {notice && (
          <p
            role="status"
            className="rounded-[10px] border border-accent/30 bg-status-success-bg px-3.5 py-2.5 font-label text-label-md text-on-status-success-bg"
          >
            {notice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-status-error-bg px-3.5 py-2.5 font-label text-label-md text-on-status-error-bg"
          >
            {error}
          </p>
        )}
      </Card>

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
