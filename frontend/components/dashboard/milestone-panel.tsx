import { Card } from '@/frontend/components/ui/card';
import { daysUntil } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';

type Milestone = {
  record: CompanyRecord;
  date: string;
  type: 'สัมภาษณ์' | 'ตอบรับข้อเสนอ';
};

export function MilestonePanel({
  records,
  onOpen,
}: {
  records: CompanyRecord[];
  onOpen: (record: CompanyRecord) => void;
}) {
  const items: Milestone[] = records
    .flatMap((record): Milestone[] => {
      const events: Milestone[] = [];
      if (
        record.interviewAt &&
        (!record.interviewResult || record.interviewResult === 'รอสัมภาษณ์')
      )
        events.push({ record, date: record.interviewAt, type: 'สัมภาษณ์' });
      if (record.offerDeadline)
        events.push({
          record,
          date: record.offerDeadline,
          type: 'ตอบรับข้อเสนอ',
        });
      return events;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <Card as="section" padding="responsive" className="flex flex-col gap-3">
      <div>
        <h2 className="font-title text-title-lg">นัดสัมภาษณ์และกำหนดตอบรับ</h2>
        <p className="font-label text-label-sm text-text-secondary">
          แสดงวันที่บันทึกไว้ รวมวันที่ผ่านมาแล้ว · แก้ผลสัมภาษณ์หรือลบวันตอบรับเมื่อดำเนินการเสร็จ
        </p>
      </div>
      {items.length ? (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const days = daysUntil(item.date);
            const when =
              days === null
                ? ''
                : days < 0
                  ? `เลยกำหนด ${Math.abs(days)} วัน`
                  : days === 0
                    ? 'วันนี้'
                    : `อีก ${days} วัน`;
            return (
              <li key={`${item.record.id}-${item.type}`}>
                <button
                  type="button"
                  onClick={() => onOpen(item.record)}
                  className="w-full text-left flex flex-wrap gap-x-4 gap-y-1 justify-between rounded p-2 hover:bg-surface-subtle cursor-pointer"
                >
                  <span>
                    {item.record.companyName}{' '}
                    <span className="text-text-secondary">· {item.type}</span>
                  </span>
                  <span>
                    {formatThaiShortDate(item.date)} · {when}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-text-secondary text-sm">
          ยังไม่มีนัดสัมภาษณ์หรือกำหนดตอบรับ
        </p>
      )}
    </Card>
  );
}
