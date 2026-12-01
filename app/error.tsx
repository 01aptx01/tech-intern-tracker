'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-canvas text-text-primary flex items-center justify-center p-4">
      <Card
        as="section"
        padding="lg"
        role="alert"
        className="w-full max-w-lg flex flex-col gap-4"
      >
        <div className="flex items-center gap-2 text-danger">
          <Icon name="warning" size={24} />
          <span className="font-label text-label-md">WORKBOOK SETUP</span>
        </div>
        <h1 className="font-headline text-headline-lg-mobile text-text-primary">
          เปิดข้อมูล Excel ไม่สำเร็จ
        </h1>
        <p className="font-body text-body-md text-text-secondary">
          {error.message.includes('EXCEL_FILE_PATH')
            ? error.message
            : 'ตรวจสอบว่าไฟล์ยังอยู่ อ่านได้ และมีชีตกับ header ตามที่กำหนด'}
        </p>
        <ol className="list-decimal list-inside flex flex-col gap-1 font-label text-label-md text-text-secondary">
          <li>
            ตรวจค่า{' '}
            <code className="px-1 py-0.5 rounded bg-surface-subtle text-text-primary">
              EXCEL_FILE_PATH
            </code>{' '}
            ใน{' '}
            <code className="px-1 py-0.5 rounded bg-surface-subtle text-text-primary">
              .env.local
            </code>
          </li>
          <li>ปิด Microsoft Excel หากไฟล์ถูกล็อก</li>
          <li>ตรวจชื่อชีตและ header แถว 4</li>
        </ol>
        <div className="pt-2">
          <Button variant="primary" size="md" icon="refresh" onClick={reset}>
            ลองอีกครั้ง
          </Button>
        </div>
      </Card>
    </main>
  );
}
