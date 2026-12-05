import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ChangeEvent } from 'react';
import {
  useTheme,
  type ThemePreference,
} from '@/frontend/components/providers/theme-provider';
import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { companiesKey } from '@/frontend/hooks/use-companies';
import {
  browserCompanies,
  createBackup,
  importCompanies,
  readBackup,
} from './companies';
import { downloadFile } from './download';

const themes: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'สว่าง' },
  { value: 'dark', label: 'มืด' },
  { value: 'system', label: 'ตามระบบ' },
];

export function BrowserSettings() {
  const queryClient = useQueryClient();
  const { preference, setPreference } = useTheme();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function downloadBackup() {
    setError('');
    try {
      downloadFile(
        new Blob([await createBackup()], { type: 'application/json' }),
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
      const { data } = await browserCompanies.fetchCompanies();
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

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setImporting(true);
    setNotice('');
    setError('');
    try {
      if (file.size > 20 * 1024 * 1024)
        throw new Error('เลือกไฟล์ขนาดไม่เกิน 20 MB');
      const records = file.name.toLowerCase().endsWith('.xlsx')
        ? await (await import('./import-workbook')).importWorkbook(file)
        : readBackup(await file.text());
      const { added, skipped } = await importCompanies(records);
      await queryClient.invalidateQueries({ queryKey: companiesKey });
      setNotice(
        `นำเข้าแล้ว ${added} รายการ${skipped ? ` · ข้ามชื่อบริษัทที่ซ้ำ ${skipped} รายการ` : ''}`,
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : 'นำเข้าไม่สำเร็จ');
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg">
        การตั้งค่า
      </h1>
      <Card padding="responsive" className="flex flex-col gap-4">
        <h2 className="font-title text-title-lg">ข้อมูลในเบราว์เซอร์</h2>
        <p className="text-body-md text-text-secondary">
          ข้อมูลการสมัครเก็บในเบราว์เซอร์นี้ หากเปลี่ยนเครื่องหรือล้างข้อมูลเว็บไซต์
          ให้ดาวน์โหลดไฟล์สำรองไว้ก่อน
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            icon="download"
            disabled={busy || importing}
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
            disabled={busy || importing}
            onClick={() => fileInput.current?.click()}
          >
            {importing ? 'กำลังนำเข้า…' : 'นำเข้าข้อมูล'}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,.xlsx"
            onChange={(event) => void importFile(event)}
            hidden
          />
        </div>
        <p className="text-body-md text-text-secondary">
          รองรับไฟล์สำรอง JSON และไฟล์ Excel ของ Tracker (.xlsx)
          ระบบจะข้ามชื่อบริษัทที่มีอยู่แล้ว
        </p>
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
