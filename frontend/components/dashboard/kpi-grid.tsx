import { Card } from '@/frontend/components/ui/card';
import { Icon } from '@/frontend/components/ui/icon';
import { daysUntil, followUpGroup } from '@/shared/companies/analytics';
import type { CompanyRecord } from '@/shared/types/company';

interface KpiItem {
  id: string;
  labelDesktop: string;
  labelMobile: string;
  value: number;
  icon: string;
  iconClassName: string;
}

export function KpiGrid({ records }: { records: CompanyRecord[] }) {
  const total = records.length;
  const applied = records.filter(
    (record) =>
      record.userStatus === 'สมัครแล้ว รอการติดต่อ' ||
      record.userStatus === 'ไม่รับ' ||
      record.userStatus === 'กำลังดำเนินการ' ||
      record.userStatus === 'รับแล้ว',
  ).length;
  const followUp = records.filter(
    (record) => followUpGroup(record) !== null,
  ).length;
  const deadline30 = records.filter((record) => {
    const days = daysUntil(record.applicationDeadline);
    return (
      (record.announcementStatus === 'เปิดรับ' ||
        record.announcementStatus === 'Rolling') &&
      days !== null &&
      days >= 0 &&
      days <= 30
    );
  }).length;

  const items: KpiItem[] = [
    {
      id: 'total',
      labelDesktop: 'บริษัททั้งหมด',
      labelMobile: 'บริษัททั้งหมด',
      value: total,
      icon: 'apartment',
      iconClassName: 'text-text-secondary',
    },
    {
      id: 'applied',
      labelDesktop: 'สมัครแล้ว',
      labelMobile: 'สมัครแล้ว',
      value: applied,
      icon: 'task_alt',
      iconClassName: 'text-accent',
    },
    {
      id: 'followUp',
      labelDesktop: 'ติดตามภายใน 7 วัน',
      labelMobile: 'ติดตาม 7 วัน',
      value: followUp,
      icon: 'notifications_active',
      iconClassName: 'text-on-status-warning-bg',
    },
    {
      id: 'deadline30',
      labelDesktop: 'กำหนดส่งใน 30 วัน',
      labelMobile: 'ส่งใน 30 วัน',
      value: deadline30,
      icon: 'event',
      iconClassName: 'text-on-status-info-bg',
    },
  ];

  return (
    <section
      aria-label="สรุปตัวเลขสำคัญ"
      className="motion-stagger grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4"
    >
      {items.map((item) => (
        <Card
          key={item.id}
          as="article"
          padding="base"
          className="flex flex-col gap-1"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-text-secondary">
              <span className="hidden lg:inline">{item.labelDesktop}</span>
              <span className="lg:hidden">{item.labelMobile}</span>
            </span>
            <Icon
              name={item.icon}
              size={18}
              className={`hidden lg:inline-block ${item.iconClassName}`}
            />
          </div>
          <p className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary tabular-nums">
            {item.id === 'followUp' ? (
              <a
                className="hover:underline focus-visible:outline focus-visible:outline-accent"
                href="#follow-up-panel"
                aria-label={`ดูรายการติดตาม ${item.value} รายการ`}
              >
                {item.value}
              </a>
            ) : (
              item.value
            )}
          </p>
        </Card>
      ))}
    </section>
  );
}
