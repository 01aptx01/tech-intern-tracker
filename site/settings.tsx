import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import {
  useTheme,
  type ThemePreference,
} from '@/frontend/components/providers/theme-provider';
import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { TextInput } from '@/frontend/components/ui/input';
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

const themes: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'สว่าง' },
  { value: 'dark', label: 'มืด' },
  { value: 'system', label: 'ตามระบบ' },
];

interface CloudSettings {
  client: CompaniesClient;
  importRecords: (records: CompanyRecord[], browserId?: string) => ReturnType<typeof importCompanies>;
  hasBrowserRecords: boolean;
  onBrowserImported: () => void;
}

export function TrackerSettings({ cloud }: { cloud?: CloudSettings }) {
  const client = cloud?.client ?? browserCompanies;
  const queryClient = useQueryClient();
  const { preference, setPreference } = useTheme();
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
        ? await cloud.importRecords(records, source === 'browser' ? localTrackerId() : undefined)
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
    <>
      <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg">
        การตั้งค่า
      </h1>
      <Card padding="responsive" className="flex flex-col gap-4">
        <h2 className="font-title text-title-lg">
          {cloud ? 'ข้อมูลในบัญชี' : 'ข้อมูลในเบราว์เซอร์'}
        </h2>
        <p className="text-body-md text-text-secondary">
          {cloud
            ? 'เปิดเว็บด้วยบัญชี ChatGPT เดียวกันบนเครื่องอื่นเพื่อใช้ข้อมูลชุดนี้'
            : 'ข้อมูลการสมัครเก็บในเบราว์เซอร์นี้ เข้าสู่ระบบเพื่อย้ายข้อมูลไปใช้ข้ามเครื่อง'}
        </p>
        {cloud?.hasBrowserRecords && (
          <div id="browser-import" className="flex flex-col items-start gap-2 rounded-lg bg-surface-subtle p-3">
            <p className="text-body-md text-text-secondary">
              คัดลอกรายการจากเบราว์เซอร์นี้เข้าบัญชีที่กำลังใช้อยู่ ระบบจะข้ามชื่อบริษัทที่ซ้ำ
            </p>
            <Button
              variant="secondary"
              icon="cloud_upload"
              disabled={busy || Boolean(importing)}
              onClick={() => void importRecords('browser', async () =>
                (await browserCompanies.fetchCompanies()).data.records,
              )}
            >
              {importing === 'browser' ? 'กำลังย้ายข้อมูล…' : 'ย้ายข้อมูลจากเบราว์เซอร์นี้'}
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            icon="download"
            disabled={busy || Boolean(importing)}
            onClick={() => void downloadExcel()}
          >
            {busy ? 'กำลังสร้างไฟล์…' : 'ดาวน์โหลด Excel'}
          </Button>
          <Button
            variant="secondary"
            icon="download"
            onClick={() => void downloadBackup()}
          >
            ดาวน์โหลดไฟล์สำรอง
          </Button>
          <Button
            variant="secondary"
            icon="upload"
            disabled={busy || Boolean(importing)}
            onClick={() => fileInput.current?.click()}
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
        <p className="text-body-md text-text-secondary">
          รองรับไฟล์สำรอง JSON และไฟล์ Excel ของ Tracker (.xlsx)
          ระบบจะข้ามชื่อบริษัทที่มีอยู่แล้ว
        </p>
        <div id="settings-sheet-import" hidden={!showSheetForm}>
          <form
            onSubmit={importSheet}
            className="flex max-w-xl flex-col items-start gap-3"
          >
            <label
              htmlFor="settings-sheet-link"
              className="font-label text-label-lg"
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
              className="text-body-md text-text-secondary"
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
          <p role="status" className="text-body-md text-accent">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="text-body-md text-danger">
            {error}
          </p>
        )}
      </Card>
      <Card padding="responsive" className="flex flex-col gap-4">
        <h2 className="font-title text-title-lg">ธีม</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="ธีม">
          {themes.map(({ value, label }) => (
            <Button
              key={value}
              aria-pressed={preference === value}
              variant={preference === value ? 'primary' : 'secondary'}
              onClick={() => setPreference(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </Card>
    </>
  );
}
