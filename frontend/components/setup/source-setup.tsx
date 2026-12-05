'use client';

import Link from 'next/link';
import { useState, type SubmitEvent } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';

const options = [
  {
    id: 'create',
    label: 'สร้าง Excel ใหม่',
    detail: 'ตั้งชื่อไฟล์แล้วเริ่มจากตารางเปล่า',
    icon: 'note_add',
  },
  {
    id: 'upload',
    label: 'อัปโหลด Excel',
    detail: 'เลือกไฟล์ .xlsx ของ Tracker จากเครื่อง',
    icon: 'upload_file',
  },
  {
    id: 'google',
    label: 'ใช้ Google Sheets',
    detail: 'เชื่อมต่อด้วยลิงก์ชีต',
    icon: 'table_chart',
  },
] as const;

const fieldClass =
  'w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-text-primary';
const linkClass = 'text-accent underline underline-offset-4';
const headers = {
  'X-Requested-With': 'tech-intern-tracker',
  'Content-Type': 'application/json',
};

interface SourceSetupProps {
  returnToSettings?: boolean;
  googleEmail?: string;
  previousSource?: 'excel' | 'google';
  recovery?: boolean;
}

export function SourceSetup({
  returnToSettings,
  googleEmail,
  previousSource,
  recovery,
}: SourceSetupProps) {
  const [choice, setChoice] = useState<(typeof options)[number]['id']>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [choosingFolder, setChoosingFolder] = useState(false);
  const [keyEmail, setKeyEmail] = useState<string>();
  const [replaceKey, setReplaceKey] = useState(false);

  async function submit(url: string, init: RequestInit) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(url, init);
      if (response.status === 204) {
        setBusy(false);
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          body?.error?.message ?? 'บันทึกแหล่งข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง',
        );
      }
      window.location.assign(returnToSettings ? '/?tab=settings' : '/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'บันทึกแหล่งข้อมูลไม่สำเร็จ');
      setBusy(false);
    }
  }

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (choice === 'create') {
      const button = event.nativeEvent.submitter;
      const chooseFolder =
        button instanceof HTMLButtonElement && button.value === 'choose-folder';
      setChoosingFolder(chooseFolder);
      await submit('/api/excel/new', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: fields.get('name'), chooseFolder }),
      });
      setChoosingFolder(false);
    } else if (choice === 'upload') {
      await submit('/api/excel/new', {
        method: 'PUT',
        headers: { 'X-Requested-With': headers['X-Requested-With'] },
        body: fields,
      });
    } else if (choice === 'google') {
      setBusy(true);
      const key = fields.get('key');
      try {
        if (key instanceof File && key.size > 100_000)
          throw new Error('ไฟล์กุญแจ Google ต้องมีขนาดไม่เกิน 100 KB');
        const credentials =
          key instanceof File && key.size ? await key.text() : undefined;
        await submit('/api/source/google', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            spreadsheet: fields.get('sheet'),
            credentials,
          }),
        });
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : 'อ่านไฟล์กุญแจ Google ไม่สำเร็จ',
        );
        setBusy(false);
      }
    }
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 sm:px-8 sm:py-16 text-text-primary">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-2">
          <p className="font-label text-sm text-text-secondary">
            Tech Intern Tracker
          </p>
          <h1 className="font-headline text-3xl">
            {returnToSettings ? 'เปลี่ยนแหล่งข้อมูล' : 'เริ่มต้นใช้งาน'}
          </h1>
          <p className="text-text-secondary">
            {recovery
              ? 'เปิดข้อมูลเดิมไม่สำเร็จ เลือกแหล่งข้อมูลอีกครั้งเพื่อใช้งานต่อ'
              : 'เลือกวิธีเก็บข้อมูลการสมัครฝึกงานของคุณ'}
          </p>
        </header>
        <div className="grid gap-3 sm:grid-cols-3">
          {options.map(({ id, label, detail, icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={choice === id}
              disabled={busy}
              onClick={() => {
                setChoice(id);
                setError('');
                setKeyEmail(undefined);
                setReplaceKey(false);
              }}
              className={`flex min-h-28 flex-col items-start gap-2 rounded-xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${choice === id ? 'border-accent bg-surface-subtle' : 'border-border bg-surface hover:bg-surface-subtle'}`}
            >
              <Icon name={icon} size={24} className="text-accent" />
              <span className="font-label font-semibold">{label}</span>
              <span className="text-sm text-text-secondary">{detail}</span>
            </button>
          ))}
        </div>
        {choice && (
          <Card padding="responsive">
            <form
              key={choice}
              onSubmit={onSubmit}
              className="flex flex-col gap-4"
            >
              {choice === 'create' && (
                <label className="flex flex-col gap-2">
                  ชื่อไฟล์
                  <input
                    name="name"
                    className={fieldClass}
                    defaultValue="รายการฝึกงาน"
                    maxLength={80}
                    required
                    disabled={busy}
                  />
                </label>
              )}
              {choice === 'upload' && (
                <label className="flex flex-col gap-2">
                  เลือกไฟล์ Excel จากเครื่อง
                  <input
                    type="file"
                    name="workbook"
                    accept=".xlsx"
                    className={fieldClass}
                    required
                    disabled={busy}
                  />
                  <span className="text-sm text-text-secondary">
                    ระบบจะใช้สำเนาของไฟล์ที่อัปโหลด ขนาดสูงสุด 20 MB
                  </span>
                </label>
              )}
              {choice === 'google' && (
                <>
                  <label className="flex flex-col gap-2">
                    ลิงก์ Google Sheets
                    <input
                      name="sheet"
                      className={fieldClass}
                      placeholder="https://docs.google.com/spreadsheets/…"
                      required
                      disabled={busy}
                    />
                  </label>
                  {googleEmail && !replaceKey && (
                    <button
                      type="button"
                      className={`self-start text-sm ${linkClass}`}
                      disabled={busy}
                      onClick={() => setReplaceKey(true)}
                    >
                      เปลี่ยนไฟล์กุญแจ Google
                    </button>
                  )}
                  {(!googleEmail || replaceKey) && (
                    <label className="flex flex-col gap-2">
                      ไฟล์กุญแจ Google (.json)
                      <input
                        type="file"
                        name="key"
                        accept=".json,application/json"
                        className={fieldClass}
                        required
                        disabled={busy}
                        onChange={async (event) => {
                          const field = event.currentTarget;
                          const file = field.files?.[0];
                          setKeyEmail(undefined);
                          setError('');
                          if (!file || file.size > 100_000) return;
                          try {
                            const key = JSON.parse(await file.text());
                            if (
                              field.files?.[0] === file &&
                              typeof key?.client_email === 'string'
                            )
                              setKeyEmail(key.client_email);
                          } catch {
                            /* The server validates the file on submit. */
                          }
                        }}
                      />
                    </label>
                  )}
                  {(keyEmail || (!replaceKey && googleEmail)) && (
                    <p className="break-all text-sm text-text-secondary">
                      แชร์ชีตให้ <strong>{keyEmail || googleEmail}</strong> ด้วยสิทธิ์
                      Editor
                    </p>
                  )}
                  <details className="text-sm text-text-secondary">
                    <summary className="cursor-pointer">
                      วิธีเตรียม Google Sheets ครั้งแรก
                    </summary>
                    <ol className="mt-2 list-decimal space-y-2 pl-5">
                      <li>
                        <a href="/api/excel/new" className={linkClass} download>
                          ดาวน์โหลดไฟล์ต้นแบบ
                        </a>{' '}
                        แล้วเปิดใน Google Drive และบันทึกเป็น Google Sheets
                      </li>
                      {!googleEmail && (
                        <li>
                          เปิด Sheets API และสร้างไฟล์ JSON ตาม{' '}
                          <a
                            href="https://developers.google.com/workspace/guides/create-credentials"
                            target="_blank"
                            rel="noreferrer"
                            className={linkClass}
                          >
                            คู่มือ Google
                          </a>
                        </li>
                      )}
                      <li>แชร์ชีตให้บัญชีที่ใช้เชื่อมต่อด้วยสิทธิ์ Editor แล้ววางลิงก์ด้านบน</li>
                    </ol>
                  </details>
                </>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={busy}>
                  {busy
                    ? choosingFolder
                      ? 'รอเลือกโฟลเดอร์…'
                      : 'กำลังเตรียมข้อมูล…'
                    : choice === 'create'
                      ? 'สร้างและเริ่มใช้งาน'
                      : choice === 'upload'
                        ? 'อัปโหลดและเริ่มใช้งาน'
                        : 'เชื่อมต่อ Google Sheets'}
                </Button>
                {choice === 'create' && (
                  <Button
                    type="submit"
                    value="choose-folder"
                    variant="secondary"
                    icon="folder_open"
                    disabled={busy}
                  >
                    เลือกโฟลเดอร์และสร้าง
                  </Button>
                )}
              </div>
            </form>
          </Card>
        )}
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4 text-sm">
          {returnToSettings && (
            <Link href="/?tab=settings" className={linkClass}>
              กลับการตั้งค่า
            </Link>
          )}
          {previousSource && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() =>
                void submit('/api/source', {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({ source: previousSource }),
                })
              }
            >
              ใช้{previousSource === 'excel' ? 'ไฟล์ Excel' : ' Google Sheets'}
              ที่เคยเชื่อมต่อ
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
