'use client';
import { useState } from 'react';
import type { CompanyRecord } from '@/shared/types/company';
import { formatThaiShortDate } from '@/frontend/companies/format';
import { announcementWarnings } from '@/shared/companies/analytics';

export function CompareView({
  records,
  onOpen,
}: {
  records: CompanyRecord[];
  onOpen: (record: CompanyRecord) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [unit, setUnit] = useState('วัน');
  const [minimum, setMinimum] = useState('');
  const [sort, setSort] = useState('name');
  const selected = records
    .filter((r) => ids.includes(r.id))
    .filter(
      (r) =>
        !minimum ||
        (r.allowanceUnit === unit &&
          r.allowanceAmount !== null &&
          Number(r.allowanceAmount) >= Number(minimum)),
    );
  const sorted = [...selected].sort((a, b) => {
    if (sort === 'allowance') {
      const aValue =
        a.allowanceUnit === unit && a.allowanceAmount !== null
          ? Number(a.allowanceAmount)
          : null;
      const bValue =
        b.allowanceUnit === unit && b.allowanceAmount !== null
          ? Number(b.allowanceAmount)
          : null;
      if (aValue === null && bValue !== null) return 1;
      if (aValue !== null && bValue === null) return -1;
      if (aValue !== null && bValue !== null && aValue !== bValue)
        return bValue - aValue;
    }
    return a.companyName.localeCompare(b.companyName, 'th');
  });
  const rows: { label: string; value: (r: CompanyRecord) => string }[] = [
    {
      label: 'ตำแหน่งที่สนใจ',
      value: (r) => r.interestedPositions || r.openPrograms.join(', ') || '—',
    },
    { label: 'สถานะสมัคร', value: (r) => r.userStatus ?? 'ยังไม่สมัคร' },
    {
      label: 'สถานะประกาศ',
      value: (r) =>
        `${r.announcementStatus} · ตรวจล่าสุด ${formatThaiShortDate(r.verifiedAt)}`,
    },
    { label: 'ที่ตั้ง', value: (r) => r.thailandLocation || '—' },
    { label: 'รูปแบบทำงาน', value: (r) => r.workMode || '—' },
    { label: 'การเดินทาง', value: (r) => r.travelNotes || '—' },
    {
      label: 'เบี้ยเลี้ยง',
      value: (r) =>
        r.allowanceAmount !== null
          ? `${Number(r.allowanceAmount).toLocaleString('th-TH')} บาท${r.allowanceUnit ? `/${r.allowanceUnit}` : ' (ไม่ระบุหน่วย)'}${r.allowance ? ` · ${r.allowance}` : ''}`
          : r.allowance || '—',
    },
    { label: 'ช่วงฝึกงาน', value: (r) => r.internshipPeriod || '—' },
    {
      label: 'กำหนดส่ง',
      value: (r) => formatThaiShortDate(r.applicationDeadline),
    },
    {
      label: 'ตรวจประกาศ',
      value: (r) => announcementWarnings(r).join(' · ') || 'ตรวจภายใน 30 วัน',
    },
  ];
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg">
          เปรียบเทียบบริษัท
        </h1>
        <p className="text-text-secondary">
          เลือกบริษัทเพื่อดูข้อมูลประกอบการตัดสินใจเคียงกัน
        </p>
      </div>
      <fieldset className="rounded-[12px] border border-border bg-surface p-4">
        <legend className="font-label text-label-lg">
          เลือกบริษัท ({ids.length})
        </legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {records.map((r) => (
            <label key={r.id} className="flex items-center gap-2 min-h-11">
              <input
                type="checkbox"
                checked={ids.includes(r.id)}
                onChange={(e) =>
                  setIds((old) =>
                    e.target.checked
                      ? [...old, r.id]
                      : old.filter((id) => id !== r.id),
                  )
                }
              />
              {r.companyName}
            </label>
          ))}
        </div>
        {records.length === 0 && <p>ยังไม่มีบริษัท</p>}
      </fieldset>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col text-sm gap-1">
          หน่วยสำหรับเปรียบเทียบ
          <select
            className="stitch-select min-h-11 rounded border border-border bg-surface px-3"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          >
            <option value="วัน">บาท/วัน</option>
            <option value="เดือน">บาท/เดือน</option>
            <option value="ชั่วโมง">บาท/ชั่วโมง</option>
            <option value="ครั้ง">บาท/ครั้ง</option>
          </select>
        </label>
        <label className="flex flex-col text-sm gap-1">
          เบี้ยเลี้ยงขั้นต่ำ (บาท)
          <input
            className="min-h-11 rounded border border-border bg-surface px-3 w-40"
            type="number"
            min="0"
            value={minimum}
            onChange={(e) => setMinimum(e.target.value)}
          />
        </label>
        <label className="flex flex-col text-sm gap-1">
          เรียงตาม
          <select
            className="stitch-select min-h-11 rounded border border-border bg-surface px-3"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="name">ชื่อบริษัท</option>
            <option value="allowance">เบี้ยเลี้ยงมากไปน้อย</option>
          </select>
        </label>
      </div>
      <p className="text-text-secondary text-sm">
        การกรองและเรียงเบี้ยเลี้ยงใช้เฉพาะจำนวนที่ระบุหน่วยตรงกัน ไม่มีการแปลงระหว่างวันและเดือน
        · ข้อมูลแบบข้อความเดิมยังแสดงได้
      </p>
      {sorted.length === 0 ? (
        <p className="p-4 rounded border border-border bg-surface">
          {ids.length
            ? 'ไม่มีบริษัทที่ตรงกับตัวกรอง'
            : 'เลือกบริษัทอย่างน้อยหนึ่งแห่งเพื่อเริ่มเปรียบเทียบ'}
        </p>
      ) : (
        <div className="overflow-x-auto rounded border border-border bg-surface">
          <table className="min-w-full text-left border-collapse">
            <caption className="sr-only">ตารางเปรียบเทียบบริษัทที่เลือก</caption>
            <thead>
              <tr>
                <th scope="col" className="p-3 min-w-36">
                  ข้อมูล
                </th>
                {sorted.map((r) => (
                  <th key={r.id} scope="col" className="p-3 min-w-56">
                    <button
                      type="button"
                      className="text-accent hover:underline"
                      onClick={() => onOpen(r)}
                    >
                      {r.companyName}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-border">
                  <th scope="row" className="p-3 align-top">
                    {row.label}
                  </th>
                  {sorted.map((r) => (
                    <td
                      key={r.id}
                      className="p-3 align-top whitespace-pre-wrap break-words"
                    >
                      {row.value(r)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
