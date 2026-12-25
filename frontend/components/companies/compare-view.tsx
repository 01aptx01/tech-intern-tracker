'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/frontend/components/ui/badge';
import { Button } from '@/frontend/components/ui/button';
import { CompanyAvatar } from '@/frontend/components/ui/company-avatar';
import { Icon } from '@/frontend/components/ui/icon';
import { daysUntil, announcementWarnings } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';

export interface CompareViewProps {
  records: CompanyRecord[];
  onOpen: (record: CompanyRecord) => void;
  selectedIds?: string[];
  onChangeSelectedIds?: (ids: string[]) => void;
}

export function CompareView({
  records,
  onOpen,
  selectedIds,
  onChangeSelectedIds,
}: CompareViewProps) {
  const [internalIds, setInternalIds] = useState<string[]>([]);
  const ids = selectedIds ?? internalIds;
  const setIds = (next: string[] | ((old: string[]) => string[])) => {
    const resolved = typeof next === 'function' ? next(ids) : next;
    if (onChangeSelectedIds) onChangeSelectedIds(resolved);
    else setInternalIds(resolved);
  };

  const [unit, setUnit] = useState('วัน');
  const [minimum, setMinimum] = useState('');
  const [sort, setSort] = useState('name');
  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(true);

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

  // Auto-highlight calculations for Smart Compare
  const maxAllowance = useMemo(() => {
    let max: number | null = null;
    for (const r of sorted) {
      if (r.allowanceUnit === unit && r.allowanceAmount !== null && r.allowanceAmount !== '') {
        const val = Number(r.allowanceAmount);
        if (max === null || val > max) max = val;
      }
    }
    return max;
  }, [sorted, unit]);

  const hasOnsite = sorted.some((r) => /on[- ]?site/i.test(r.workMode ?? ''));
  const hasFlexible = sorted.some((r) =>
    /hybrid|remote|wfh/i.test(r.workMode ?? ''),
  );

  type CompareRow = {
    id: string;
    label: string;
    value: (r: CompanyRecord) => string;
    subtext?: (r: CompanyRecord) => string | null;
    isBest?: (r: CompanyRecord) => string | null;
  };

  const rows: CompareRow[] = [
    {
      id: 'allowance',
      label: 'เบี้ยเลี้ยง & สวัสดิการ',
      value: (r) =>
        r.allowanceAmount !== null && r.allowanceAmount !== ''
          ? `${Number(r.allowanceAmount).toLocaleString('th-TH')} บาท${r.allowanceUnit ? `/${r.allowanceUnit}` : ' (ไม่ระบุหน่วย)'}`
          : r.allowance || '—',
      subtext: (r) =>
        r.allowanceAmount !== null && r.allowanceAmount !== '' && r.allowance
          ? r.allowance
          : null,
      isBest: (r) => {
        if (
          sorted.length > 1 &&
          maxAllowance !== null &&
          r.allowanceUnit === unit &&
          r.allowanceAmount !== null &&
          Number(r.allowanceAmount) === maxAllowance
        ) {
          return 'สูงสุด';
        }
        return null;
      },
    },
    {
      id: 'status',
      label: 'สถานะสมัครปัจจุบัน',
      value: (r) => r.userStatus ?? 'ยังไม่สมัคร',
      subtext: (r) => {
        if (r.interviewAt && (!r.interviewResult || r.interviewResult === 'รอสัมภาษณ์')) {
          const d = daysUntil(r.interviewAt);
          return `สัมภาษณ์ ${formatThaiShortDate(r.interviewAt)}${d !== null && d >= 0 ? ` (อีก ${d} วัน)` : ''}`;
        }
        return null;
      },
    },
    {
      id: 'workMode',
      label: 'รูปแบบทำงาน & เดินทาง',
      value: (r) => r.workMode || '—',
      subtext: (r) =>
        [r.thailandLocation, r.travelNotes].filter(Boolean).join(' · ') || null,
      isBest: (r) => {
        if (
          sorted.length > 1 &&
          hasOnsite &&
          hasFlexible &&
          /hybrid|remote|wfh/i.test(r.workMode ?? '')
        ) {
          return 'ยืดหยุ่นกว่า';
        }
        return null;
      },
    },
    {
      id: 'period',
      label: 'ช่วงฝึกงาน & กำหนดสำคัญ',
      value: (r) => r.internshipPeriod || '—',
      subtext: (r) => {
        const parts: string[] = [];
        if (r.applicationDeadline) {
          const d = daysUntil(r.applicationDeadline);
          parts.push(
            `กำหนดส่ง ${formatThaiShortDate(r.applicationDeadline)}${d !== null && d >= 0 ? ` (อีก ${d} วัน)` : ''}`,
          );
        }
        if (r.offerDeadline) {
          parts.push(`ตอบรับภายใน ${formatThaiShortDate(r.offerDeadline)}`);
        }
        return parts.join(' · ') || null;
      },
    },
    {
      id: 'position',
      label: 'ตำแหน่งที่สนใจ',
      value: (r) => r.interestedPositions || r.openPrograms.join(', ') || '—',
    },
    {
      id: 'announcement',
      label: 'สถานะประกาศ',
      value: (r) =>
        `${r.announcementStatus} · ตรวจล่าสุด ${formatThaiShortDate(r.verifiedAt)}`,
      subtext: (r) => announcementWarnings(r).join(' · ') || null,
    },
    {
      id: 'notes',
      label: 'สายงาน & หมายเหตุ',
      value: (r) => r.techRoles.join(', ') || '—',
      subtext: (r) => r.personalNotes || null,
    },
  ];

  const visibleRows =
    !diffOnly || sorted.length < 2
      ? rows
      : rows.filter((row) => {
          const values = new Set(
            sorted.map(
              (r) =>
                `${row.value(r)}|${row.subtext ? (row.subtext(r) ?? '') : ''}`,
            ),
          );
          return values.size > 1;
        });

  const getHeaderHighlight = (r: CompanyRecord) => {
    if (r.userStatus === 'รับแล้ว')
      return { text: '✓ ได้รับข้อเสนอแล้ว (Offer)', tone: 'success' as const };
    if (
      maxAllowance !== null &&
      sorted.length > 1 &&
      r.allowanceUnit === unit &&
      r.allowanceAmount !== null &&
      Number(r.allowanceAmount) === maxAllowance
    )
      return {
        text: `★ เบี้ยเลี้ยงสูงสุด (${Number(r.allowanceAmount).toLocaleString('th-TH')} ฿/${unit})`,
        tone: 'success' as const,
      };
    if (
      r.interviewAt &&
      (!r.interviewResult || r.interviewResult === 'รอสัมภาษณ์')
    ) {
      const d = daysUntil(r.interviewAt);
      return {
        text:
          d !== null && d >= 0
            ? `สัมภาษณ์อีก ${d} วัน`
            : `สัมภาษณ์ ${formatThaiShortDate(r.interviewAt)}`,
        tone: 'warning' as const,
      };
    }
    return null;
  };

  return (
    <section className="flex flex-col gap-5">
      {/* Header matching R3 */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary tabular-nums">
            เปรียบเทียบอัจฉริยะ ({sorted.length} บริษัท)
          </h1>
          <p className="font-body text-body-md text-text-secondary">
            ไฮไลต์จุดเด่นที่ดีที่สุดในแต่ละแถวอัตโนมัติ · กดสลับ &ldquo;เฉพาะจุดที่ต่าง&rdquo; เพื่อตัดสินใจเร็วขึ้น
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Diff Only Toggle Switch */}
          <div className="inline-flex items-center gap-2.5 min-h-11 px-3.5 rounded-[12px] border border-border bg-surface">
            <button
              type="button"
              role="switch"
              aria-checked={diffOnly}
              aria-label="แสดงเฉพาะจุดที่ต่าง (Diff Only)"
              onClick={() => setDiffOnly((prev) => !prev)}
              className="stitch-toggle"
            >
              <span className="stitch-toggle-thumb" />
            </button>
            <span className="font-label text-label-sm text-text-primary whitespace-nowrap">
              แสดงเฉพาะจุดที่ต่าง (Diff Only)
            </span>
          </div>

          <Button
            variant="primary"
            size="md"
            icon={pickerOpen ? 'expand_less' : 'add'}
            onClick={() => setPickerOpen((prev) => !prev)}
          >
            {pickerOpen ? 'ซ่อนตัวเลือก' : 'เพิ่มบริษัทเทียบ'}
          </Button>
        </div>
      </header>

      {/* Company Selection & Controls Panel */}
      <div className="rounded-[16px] border border-border bg-surface p-4 flex flex-col gap-4">
        {pickerOpen && (
          <fieldset className="flex flex-col gap-2.5">
            <legend className="font-label text-label-md font-semibold text-text-primary mb-1">
              เลือกบริษัท ({ids.length})
            </legend>
            {records.length === 0 ? (
              <p className="font-body text-body-md text-text-secondary">
                ยังไม่มีบริษัท
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {records.map((r) => {
                  const checked = ids.includes(r.id);
                  return (
                    <label
                      key={r.id}
                      className={`inline-flex items-center gap-2 min-h-10 px-3 rounded-full border font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                        checked
                          ? 'border-accent bg-surface-subtle text-accent'
                          : 'border-border bg-canvas/50 text-text-primary hover:border-accent/60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setIds((old) =>
                            e.target.checked
                              ? [...old, r.id]
                              : old.filter((id) => id !== r.id),
                          )
                        }
                        className="stitch-checkbox"
                      />
                      <span>{r.companyName}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        )}

        <div className="flex flex-wrap gap-3 items-end pt-1 border-t border-border/60">
          <label className="flex flex-col text-sm gap-1 font-label text-label-sm text-text-secondary">
            หน่วยสำหรับเปรียบเทียบ
            <select
              className="stitch-select min-h-10 rounded-[10px] border border-border bg-canvas px-3 text-text-primary font-label text-label-md"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              <option value="วัน">บาท/วัน</option>
              <option value="เดือน">บาท/เดือน</option>
              <option value="ชั่วโมง">บาท/ชั่วโมง</option>
              <option value="ครั้ง">บาท/ครั้ง</option>
            </select>
          </label>
          <label className="flex flex-col text-sm gap-1 font-label text-label-sm text-text-secondary">
            เบี้ยเลี้ยงขั้นต่ำ (บาท)
            <input
              className="min-h-10 rounded-[10px] border border-border bg-canvas px-3 w-40 text-text-primary font-label text-label-md tabular-nums"
              type="number"
              min="0"
              value={minimum}
              onChange={(e) => setMinimum(e.target.value)}
              placeholder="0"
            />
          </label>
          <label className="flex flex-col text-sm gap-1 font-label text-label-sm text-text-secondary">
            เรียงตาม
            <select
              className="stitch-select min-h-10 rounded-[10px] border border-border bg-canvas px-3 text-text-primary font-label text-label-md"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="name">ชื่อบริษัท</option>
              <option value="allowance">เบี้ยเลี้ยงมากไปน้อย</option>
            </select>
          </label>
          <p className="text-text-secondary font-label text-label-sm ml-auto max-w-md">
            กรองและเรียงเบี้ยเลี้ยงเฉพาะหน่วยที่ตรงกัน ไม่แปลงระหว่างวันและเดือน
          </p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="p-8 rounded-[16px] border border-dashed border-border bg-surface text-center flex flex-col items-center gap-2">
          <Icon name="compare_arrows" size={24} className="text-text-secondary" />
          <p className="font-body text-body-md text-text-secondary">
            {ids.length
              ? 'ไม่มีบริษัทที่ตรงกับตัวกรอง'
              : 'เลือกบริษัทอย่างน้อยหนึ่งแห่งเพื่อเริ่มเปรียบเทียบ'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Rich Company Header Cards (visual highlight strip above the semantic table) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {sorted.map((r) => {
              const highlight = getHeaderHighlight(r);
              return (
                <article
                  key={r.id}
                  className={`rounded-[16px] border p-4 bg-surface flex flex-col gap-3 ${
                    highlight?.tone === 'success'
                      ? 'border-accent'
                      : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpen(r)}
                      className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer group"
                    >
                      <CompanyAvatar name={r.companyName} size="md" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-[15px] leading-[20px] font-semibold text-text-primary group-hover:text-accent truncate">
                          {r.companyName}
                        </span>
                        <span className="font-label text-label-sm text-text-secondary truncate">
                          {r.openPrograms[0] ||
                            r.interestedPositions ||
                            r.techRoles[0] ||
                            '—'}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`เอา ${r.companyName} ออก`}
                      onClick={() =>
                        setIds((old) => old.filter((id) => id !== r.id))
                      }
                      className="text-text-secondary hover:text-text-primary p-1 rounded-[6px] cursor-pointer shrink-0"
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                  {highlight && (
                    <Badge tone={highlight.tone} className="w-fit">
                      {highlight.text}
                    </Badge>
                  )}
                </article>
              );
            })}
          </div>

          {/* Semantic Side-by-Side Comparison Table (clean exact columnheader text) */}
          <div className="overflow-x-auto rounded-[16px] border border-border bg-surface">
            <table className="min-w-full text-left border-collapse">
              <caption className="sr-only">ตารางเปรียบเทียบบริษัทที่เลือก</caption>
              <thead>
                <tr className="bg-surface-subtle/50 border-b border-border">
                  <th
                    scope="col"
                    className="p-4 min-w-44 font-label text-label-md text-text-secondary"
                  >
                    ข้อมูล
                  </th>
                  {sorted.map((r) => (
                    <th
                      key={r.id}
                      scope="col"
                      className="p-4 min-w-56 font-title text-label-lg text-text-primary"
                    >
                      <button
                        type="button"
                        className="text-accent hover:underline cursor-pointer text-left"
                        onClick={() => onOpen(r)}
                      >
                        {r.companyName}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleRows.map((row) => (
                  <tr key={row.id}>
                    <th
                      scope="row"
                      className="p-4 align-top font-label text-label-md text-text-secondary font-medium"
                    >
                      {row.label}
                    </th>
                    {sorted.map((r) => {
                      const bestLabel = row.isBest?.(r) ?? null;
                      const sub = row.subtext?.(r) ?? null;
                      return (
                        <td
                          key={r.id}
                          className="p-4 align-top whitespace-pre-wrap break-words"
                        >
                          <div
                            className={
                              bestLabel
                                ? 'rounded-[12px] bg-status-success-bg/60 border border-accent/30 px-3 py-2.5 flex flex-col gap-0.5'
                                : 'flex flex-col gap-0.5'
                            }
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`font-body text-body-md font-medium ${
                                  bestLabel
                                    ? 'text-on-status-success-bg font-semibold'
                                    : 'text-text-primary'
                                }`}
                              >
                                {row.value(r)}
                              </span>
                              {bestLabel && (
                                <span className="font-label text-label-sm font-semibold text-on-status-success-bg">
                                  ★ {bestLabel}
                                </span>
                              )}
                            </div>
                            {sub && (
                              <span className="font-label text-label-sm text-text-secondary">
                                {sub}
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
