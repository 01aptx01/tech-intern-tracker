// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CompanyDirectory } from '@/frontend/components/companies/company-directory';
import { CompareView } from '@/frontend/components/companies/compare-view';
import { emptyCompanyInput } from '@/shared/companies/mapper';
import type { CompanyRecord } from '@/shared/types/company';

function isoOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeRecord(
  id: string,
  companyName: string,
  overrides: Partial<CompanyRecord> = {},
): CompanyRecord {
  return {
    ...emptyCompanyInput(),
    id,
    order: 1,
    companyName,
    announcementStatus: 'เปิดรับ',
    ...overrides,
  };
}

afterEach(cleanup);

describe('CompanyDirectory v2 views, chips, and compare dock', () => {
  const records: CompanyRecord[] = [
    makeRecord('ag', 'Agoda', {
      announcementStatus: 'Rolling',
      userStatus: 'สมัครแล้ว รอการติดต่อ',
      allowanceAmount: '1200',
      allowanceUnit: 'วัน',
      workMode: 'Hybrid',
      applicationDeadline: isoOffset(12),
    }),
    makeRecord('lm', 'LMWN', {
      announcementStatus: 'เปิดรับ',
      userStatus: 'กำลังดำเนินการ',
      allowanceAmount: '800',
      allowanceUnit: 'วัน',
      workMode: 'Hybrid',
      applicationDeadline: isoOffset(5),
    }),
    makeRecord('kb', 'KBTG', {
      announcementStatus: 'ปิดรับแล้ว',
      userStatus: 'รับแล้ว',
      allowanceAmount: '600',
      allowanceUnit: 'วัน',
      workMode: 'On-site',
    }),
    makeRecord('gr', 'Grab', {
      announcementStatus: 'ปิดรับแล้ว',
      userStatus: 'ไม่รับ',
      allowanceAmount: '750',
      allowanceUnit: 'วัน',
    }),
  ];

  it('switches between cards, table, and kanban board views', async () => {
    const user = userEvent.setup();
    render(
      <CompanyDirectory
        records={records}
        onOpen={vi.fn()}
        onQuickStatus={vi.fn(async () => undefined)}
        compareIds={['ag']}
        onToggleCompare={vi.fn()}
        onClearCompare={vi.fn()}
        onGoToCompare={vi.fn()}
      />,
    );

    // Default cards view displays allowance and compare dock
    expect(screen.getByText('1,200 ฿/วัน')).toBeInTheDocument();
    expect(
      screen.getByLabelText('แถบเปรียบเทียบบริษัทที่เลือก'),
    ).toBeInTheDocument();
    expect(screen.getByText('เปรียบเทียบ (1/4):')).toBeInTheDocument();

    // Switch to table view
    const desktopSwitcher = screen.getByRole('group', {
      name: 'รูปแบบการแสดงผล',
    });
    await user.click(
      within(desktopSwitcher).getByRole('button', { name: 'ตาราง' }),
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'เลือก Agoda เพื่อเปรียบเทียบ' }),
    ).toBeChecked();

    // Switch to kanban board view
    await user.click(
      within(desktopSwitcher).getByRole('button', { name: 'บอร์ด' }),
    );
    expect(screen.getByRole('region', { name: 'ยังไม่สมัคร' })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'สมัครแล้ว รอติดต่อ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'กำลังดำเนินการ / สัมภาษณ์' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'รับแล้ว (Offers)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'ไม่รับ' })).toBeInTheDocument();
  });

  it('filters records using quick filter pill chips', async () => {
    const user = userEvent.setup();
    render(
      <CompanyDirectory
        records={records}
        onOpen={vi.fn()}
        onQuickStatus={vi.fn(async () => undefined)}
      />,
    );

    await user.click(screen.getByRole('button', { name: /กำลังดำเนินการ \(1\)/ }));
    expect(screen.getByText('LMWN')).toBeInTheDocument();
    expect(screen.queryByText('Agoda')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /ทั้งหมด \(4\)/ }));
    await user.click(screen.getByRole('button', { name: /ส่งใน 30 วัน \(2\)/ }));
    expect(screen.getByText('Agoda')).toBeInTheDocument();
    expect(screen.getByText('LMWN')).toBeInTheDocument();
    expect(screen.queryByText('KBTG')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /ทั้งหมด \(4\)/ }));
    await user.click(screen.getByRole('button', { name: 'Hybrid / Remote' }));
    expect(screen.getByText('Agoda')).toBeInTheDocument();
    expect(screen.getByText('LMWN')).toBeInTheDocument();
    expect(screen.queryByText('KBTG')).not.toBeInTheDocument();
  });

  it('wires compare dock remove, clear, and navigate actions', async () => {
    const user = userEvent.setup();
    const onToggleCompare = vi.fn();
    const onClearCompare = vi.fn();
    const onGoToCompare = vi.fn();

    render(
      <CompanyDirectory
        records={records}
        onOpen={vi.fn()}
        onQuickStatus={vi.fn(async () => undefined)}
        compareIds={['ag', 'lm']}
        onToggleCompare={onToggleCompare}
        onClearCompare={onClearCompare}
        onGoToCompare={onGoToCompare}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'เอา Agoda ออกจากการเปรียบเทียบ' }),
    );
    expect(onToggleCompare).toHaveBeenCalledWith('ag');

    await user.click(screen.getByRole('button', { name: 'ล้างทั้งหมด' }));
    expect(onClearCompare).toHaveBeenCalledOnce();

    await user.click(
      screen.getByRole('button', { name: 'เปรียบเทียบ 2 บริษัท →' }),
    );
    expect(onGoToCompare).toHaveBeenCalledOnce();
  });
});

describe('CompareView smart highlights and diff-only toggle', () => {
  it('hides identical rows when Diff Only is enabled and highlights best cells', async () => {
    const user = userEvent.setup();
    const records: CompanyRecord[] = [
      makeRecord('a', 'Alpha', {
        allowanceAmount: '1200',
        allowanceUnit: 'วัน',
        workMode: 'Hybrid',
        internshipPeriod: 'Summer 2027',
      }),
      makeRecord('b', 'Beta', {
        allowanceAmount: '800',
        allowanceUnit: 'วัน',
        workMode: 'On-site',
        internshipPeriod: 'Summer 2027',
      }),
    ];

    render(
      <CompareView
        records={records}
        selectedIds={['a', 'b']}
        onOpen={vi.fn()}
      />,
    );

    // Best allowance and flexible work mode badges shown
    expect(screen.getByText('★ สูงสุด')).toBeInTheDocument();
    expect(screen.getByText('★ ยืดหยุ่นกว่า')).toBeInTheDocument();
    expect(screen.getByText('ช่วงฝึกงาน & กำหนดสำคัญ')).toBeInTheDocument();

    // Toggle Diff Only on -> identical internshipPeriod row is hidden
    await user.click(
      screen.getByRole('switch', { name: 'แสดงเฉพาะจุดที่ต่าง (Diff Only)' }),
    );
    expect(screen.queryByText('ช่วงฝึกงาน & กำหนดสำคัญ')).not.toBeInTheDocument();
    expect(screen.getByText('เบี้ยเลี้ยง & สวัสดิการ')).toBeInTheDocument();
  });
});
