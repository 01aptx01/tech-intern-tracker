import { Card } from '@/frontend/components/ui/card';
import { followUpGroup } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';

export function FollowUpPanel({
  records,
  onOpen,
}: {
  records: CompanyRecord[];
  onOpen: (record: CompanyRecord) => void;
}) {
  const groups = [
    { id: 'overdue', label: 'เกินกำหนด' },
    { id: 'today', label: 'วันนี้' },
    { id: 'upcoming', label: 'ภายใน 7 วัน' },
  ] as const;
  return (
    <Card
      id="follow-up-panel"
      as="section"
      padding="responsive"
      className="flex flex-col gap-3"
    >
      <div>
        <h2 className="font-title text-title-lg">รายการติดตาม</h2>
        <p className="text-text-secondary font-label text-label-sm">
          แสดงรายการที่ถึงกำหนดแล้วและภายใน 7 วัน ยกเว้นสถานะรับแล้วหรือไม่รับ
        </p>
      </div>
      {groups.map(({ id, label }) => {
        const items = records
          .filter((record) => followUpGroup(record) === id)
          .sort((a, b) =>
            (a.followUpAt ?? '').localeCompare(b.followUpAt ?? ''),
          );
        return (
          <div key={id} className="border-t border-border pt-3">
            <h3 className="font-label text-label-lg">
              {label} · {items.length}
            </h3>
            {items.length ? (
              <ul>
                {items.map((record) => (
                  <li key={record.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(record)}
                      className="w-full text-left rounded p-2 hover:bg-surface-subtle cursor-pointer flex justify-between gap-2"
                    >
                      <span>
                        {record.companyName}{' '}
                        <span className="text-text-secondary">
                          ·{' '}
                          {record.nextAction || record.userStatus || 'ยังไม่สมัคร'}
                        </span>
                      </span>
                      <span className="shrink-0">
                        {formatThaiShortDate(record.followUpAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-text-secondary text-sm py-2">ไม่มีรายการ</p>
            )}
          </div>
        );
      })}
    </Card>
  );
}
