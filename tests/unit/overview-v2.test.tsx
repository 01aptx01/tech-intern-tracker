// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActionCenterPanel } from '@/frontend/components/dashboard/action-center-panel';
import { KpiGrid } from '@/frontend/components/dashboard/kpi-grid';
import { StatusCharts } from '@/frontend/components/dashboard/status-chart';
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

describe('KpiGrid', () => {
  it('renders counts, percentages, urgency labels, and triggers click handlers', async () => {
    const user = userEvent.setup();
    const onFilterAll = vi.fn();
    const onFilterApplied = vi.fn();
    const onFocusActionCenter = vi.fn();
    const onFilterDeadline30 = vi.fn();

    const records: CompanyRecord[] = [
      makeRecord('1', 'Alpha', {
        userStatus: 'สมัครแล้ว รอการติดต่อ',
        followUpAt: isoOffset(0),
        applicationDeadline: isoOffset(5),
      }),
      makeRecord('2', 'Beta', {
        userStatus: 'กำลังดำเนินการ',
        applicationDeadline: isoOffset(20),
      }),
      makeRecord('3', 'Gamma', {
        userStatus: null,
        followUpAt: isoOffset(3),
      }),
      makeRecord('4', 'Delta', {
        announcementStatus: 'ปิดรับแล้ว',
        userStatus: null,
      }),
    ];

    render(
      <KpiGrid
        records={records}
        onFilterAll={onFilterAll}
        onFilterApplied={onFilterApplied}
        onFocusActionCenter={onFocusActionCenter}
        onFilterDeadline30={onFilterDeadline30}
      />,
    );

    expect(screen.getByText('(50%)')).toBeInTheDocument();
    expect(screen.getByText('วันนี้ 1 รายการ')).toBeInTheDocument();
    expect(screen.getByText('ด่วน ≤ 7 วัน: 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /บริษัททั้งหมด/ }));
    expect(onFilterAll).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: /สมัครแล้ว/ }));
    expect(onFilterApplied).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('link', { name: /ดูรายการติดตาม 2 รายการ/ }));
    expect(onFocusActionCenter).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: /กำหนดส่งใน 30 วัน/ }));
    expect(onFilterDeadline30).toHaveBeenCalledOnce();
  });
});

describe('ActionCenterPanel', () => {
  it('aggregates actionable items, skips accepted/rejected deadlines and completed interviews, and filters tabs', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();

    const active = makeRecord('a', 'Agoda', {
      userStatus: 'สมัครแล้ว รอการติดต่อ',
      followUpAt: isoOffset(0),
      nextAction: 'ส่งอีเมลติดตาม',
      applicationDeadline: isoOffset(10),
    });
    const interviewing = makeRecord('b', 'LMWN', {
      userStatus: 'กำลังดำเนินการ',
      interviewAt: isoOffset(3),
      interviewResult: 'รอสัมภาษณ์',
    });
    const accepted = makeRecord('c', 'KBTG', {
      userStatus: 'รับแล้ว',
      interviewAt: isoOffset(-2),
      interviewResult: 'ผ่าน',
      applicationDeadline: isoOffset(4),
      offerDeadline: isoOffset(7),
    });
    const rejected = makeRecord('d', 'OldCo', {
      userStatus: 'ไม่รับ',
      applicationDeadline: isoOffset(2),
    });

    render(
      <ActionCenterPanel
        records={[active, interviewing, accepted, rejected]}
        onOpen={onOpen}
      />,
    );

    // Total items: Agoda follow-up, Agoda deadline, LMWN interview, KBTG offer (4 items)
    // Excluded: KBTG completed interview, KBTG applicationDeadline, OldCo applicationDeadline
    expect(
      screen.getByRole('tab', { name: 'ทั้งหมด (4)' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/OldCo/)).not.toBeInTheDocument();

    // Filter to deadlines / offer tab
    await user.click(screen.getByRole('tab', { name: 'กำหนดส่ง' }));
    const deadlineList = screen.getByRole('list');
    expect(within(deadlineList).getAllByRole('button')).toHaveLength(2);
    expect(within(deadlineList).getByText(/KBTG — กำหนดตอบรับข้อเสนอ/)).toBeInTheDocument();
    expect(within(deadlineList).getByText(/Agoda — ปิดรับสมัคร/)).toBeInTheDocument();

    // Filter to interview / follow-up tab
    await user.click(screen.getByRole('tab', { name: 'สัมภาษณ์ / ติดตาม' }));
    const followList = screen.getByRole('list');
    expect(within(followList).getAllByRole('button')).toHaveLength(2);
    expect(within(followList).getByText(/Agoda — ส่งอีเมลติดตาม/)).toBeInTheDocument();
    expect(within(followList).getByText(/LMWN — นัดสัมภาษณ์/)).toBeInTheDocument();

    await user.click(within(followList).getByText(/LMWN — นัดสัมภาษณ์/));
    expect(onOpen).toHaveBeenCalledWith(interviewing);
  });
});

describe('StatusCharts', () => {
  it('calls filter callbacks when clicking status legend and role bars', async () => {
    const user = userEvent.setup();
    const onSelectAnnouncementStatus = vi.fn();
    const onSelectRole = vi.fn();

    const records: CompanyRecord[] = [
      makeRecord('1', 'Alpha', {
        announcementStatus: 'เปิดรับ',
        techRoles: ['Frontend', 'Backend'],
      }),
      makeRecord('2', 'Beta', {
        announcementStatus: 'Rolling',
        techRoles: ['Backend'],
      }),
    ];

    render(
      <StatusCharts
        records={records}
        onSelectAnnouncementStatus={onSelectAnnouncementStatus}
        onSelectRole={onSelectRole}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Rolling/ }));
    expect(onSelectAnnouncementStatus).toHaveBeenCalledWith('Rolling');

    await user.click(
      screen.getByRole('button', { name: 'กรองสายงาน Backend (2 บริษัท)' }),
    );
    expect(onSelectRole).toHaveBeenCalledWith('Backend');
  });
});
