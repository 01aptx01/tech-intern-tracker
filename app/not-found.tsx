import Link from 'next/link';
import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-canvas text-text-primary flex items-center justify-center p-4">
      <Card
        as="section"
        padding="lg"
        className="w-full max-w-md flex flex-col items-start gap-4"
      >
        <div className="flex items-center gap-2 text-text-secondary">
          <Icon name="search_off" size={24} />
          <span className="font-label text-label-md">404</span>
        </div>
        <h1 className="font-headline text-headline-lg-mobile text-text-primary">
          ไม่พบหน้าที่ต้องการ
        </h1>
        <p className="font-body text-body-md text-text-secondary">
          หน้าที่คุณกำลังมองหาอาจถูกย้ายหรือไม่มีอยู่ในระบบ
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-11 px-4 rounded-[8px] bg-accent text-on-accent font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change"
        >
          กลับหน้าหลัก
        </Link>
      </Card>
    </main>
  );
}
