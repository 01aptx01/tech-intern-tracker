'use client';

import { Button } from '@/frontend/components/ui/button';
import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';
import Link from 'next/link';

export default function ErrorPage({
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
        </div>
        <h1 className="font-headline text-headline-lg-mobile text-text-primary">
          เปิดข้อมูลไม่สำเร็จ
        </h1>
        <p className="font-body text-body-md text-text-secondary">
          ลองโหลดอีกครั้ง หรือเลือกแหล่งข้อมูลเพื่อใช้งานต่อ
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button variant="primary" size="md" icon="refresh" onClick={reset}>
            ลองอีกครั้ง
          </Button>
          <Link className="text-accent underline" href="/?setup=1">
            เลือกแหล่งข้อมูล
          </Link>
        </div>
      </Card>
    </main>
  );
}
