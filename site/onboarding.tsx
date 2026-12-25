import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';
import { TextInput } from '@/frontend/components/ui/input';
import { readBackup, startTracker } from './companies';
import { downloadFile, workbookFileName } from './download';

const options = [
  {
    id: 'new',
    label: 'สร้าง Excel ใหม่',
    detail: 'ตั้งชื่อไฟล์แล้วเริ่มจากตารางเปล่า',
    icon: 'note_add',
  },
  {
    id: 'excel',
    label: 'อัปโหลด Excel',
    detail: 'เลือกไฟล์ .xlsx ของ Tracker จากเครื่อง',
    icon: 'upload_file',
  },
  {
    id: 'google',
    label: 'ใช้ Google Sheets',
    detail: 'นำเข้าข้อมูลจากลิงก์ Google Sheets',
    icon: 'table_chart',
  },
] as const;

type Choice = (typeof options)[number]['id'];

export function Onboarding({ onReady }: { onReady: () => void }) {
  const [choice, setChoice] = useState<Choice>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const upload = useRef<HTMLInputElement>(null);
  const backup = useRef<HTMLInputElement>(null);

  async function complete(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      onReady();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'เริ่มใช้งานไม่สำเร็จ กรุณาลองอีกครั้ง',
      );
      setBusy(false);
    }
  }

  function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void complete(async () => {
      const fileName = workbookFileName(String(fields.get('name')));
      const { createWorkbook } = await import('./workbook-download');
      const file = await createWorkbook([]);
      if (await startTracker(fileName, [])) downloadFile(file, fileName);
    });
  }

  function importExcel(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    void complete(async () => {
      const { importWorkbook } = await import('./import-workbook');
      await startTracker(file.name, await importWorkbook(file));
    });
  }

  function restoreBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    void complete(async () => {
      if (file.size > 20 * 1024 * 1024)
        throw new Error('เลือกไฟล์ขนาดไม่เกิน 20 MB');
      await startTracker('intern-tracker.xlsx', readBackup(await file.text()));
    });
  }

  function importSheet(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void complete(async () => {
      const { importGoogleSheet } = await import('./google-sheets');
      await startTracker(
        'intern-tracker.xlsx',
        await importGoogleSheet(String(fields.get('sheet'))),
      );
    });
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 text-text-primary sm:px-8 sm:py-16">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="motion-enter flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-6 h-6 rounded-[6px] bg-accent inline-flex items-center justify-center shrink-0"
            >
              <Icon name="track_changes" size={16} className="text-on-accent" />
            </span>
            <p className="font-title text-title-lg text-text-primary tracking-tight">
              Intern Tracker
            </p>
          </div>
          <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg">
            เริ่มต้นใช้งาน
          </h1>
          <p className="text-body-md text-text-secondary">
            เลือกว่าจะเริ่มจากไฟล์ใหม่หรือใช้ข้อมูลที่มีอยู่
          </p>
        </header>
        <div className="motion-stagger grid gap-3.5 sm:grid-cols-3">
          {options.map(({ id, label, detail, icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={choice === id}
              disabled={busy}
              onClick={() => {
                setChoice(id);
                setError('');
                if (id === 'excel') upload.current?.click();
              }}
              className={`motion-choice motion-press flex cursor-pointer flex-col items-start gap-3 rounded-[16px] border bg-surface p-5 text-left transition-colors hover:border-accent/60 hover:bg-surface-subtle/40 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${choice === id ? 'border-accent' : 'border-border'}`}
            >
              <span
                aria-hidden="true"
                className="w-10 h-10 rounded-[10px] bg-surface-subtle inline-flex items-center justify-center text-accent shrink-0"
              >
                <Icon name={icon} size={22} />
              </span>
              <span className="font-title text-title-lg">{label}</span>
              <span className="text-body-md text-text-secondary">{detail}</span>
            </button>
          ))}
        </div>
        <input
          type="file"
          accept=".xlsx"
          hidden
          ref={upload}
          onChange={importExcel}
        />
        {choice === 'new' && (
          <Card as="div" className="motion-enter max-w-lg">
            <form onSubmit={create} className="flex flex-col items-start gap-3">
              <label
                htmlFor="workbook-name"
                className="font-label text-label-lg"
              >
                ชื่อไฟล์ Excel
              </label>
              <TextInput
                id="workbook-name"
                name="name"
                placeholder="เช่น ฝึกงาน 2027"
                maxLength={105}
                required
                disabled={busy}
              />
              <Button type="submit" icon="download" disabled={busy}>
                สร้างและเริ่มใช้งาน
              </Button>
            </form>
          </Card>
        )}
        {choice === 'google' && (
          <Card as="div" className="motion-enter max-w-lg">
            <form
              onSubmit={importSheet}
              className="flex flex-col items-start gap-3"
            >
              <label htmlFor="sheet-link" className="font-label text-label-lg">
                ลิงก์ Google Sheets
              </label>
              <TextInput
                id="sheet-link"
                name="sheet"
                type="url"
                placeholder="https://docs.google.com/spreadsheets/…"
                aria-describedby="sheet-hint"
                required
                disabled={busy}
              />
              <p id="sheet-hint" className="text-body-md text-text-secondary">
                ใช้ลิงก์ชีตของ Tracker ที่เปิดอ่านได้ ข้อมูลจะถูกคัดลอกมาเก็บในเบราว์เซอร์นี้
              </p>
              <Button type="submit" icon="download" disabled={busy}>
                นำเข้าและเริ่มใช้งาน
              </Button>
            </form>
          </Card>
        )}
        <div>
          <Button
            variant="ghost"
            icon="restore"
            disabled={busy}
            onClick={() => backup.current?.click()}
          >
            กู้คืนไฟล์สำรอง JSON
          </Button>
          <input
            type="file"
            accept=".json"
            hidden
            ref={backup}
            onChange={restoreBackup}
          />
        </div>
        {busy && (
          <p role="status" className="text-body-md text-text-secondary">
            กำลังเตรียมข้อมูล…
          </p>
        )}
        {error && (
          <p role="alert" className="text-body-md text-danger">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
