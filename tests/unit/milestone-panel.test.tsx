// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MilestonePanel } from '@/frontend/components/dashboard/milestone-panel';
import { emptyCompanyInput } from '@/shared/companies/mapper';
import type { CompanyRecord } from '@/shared/types/company';

afterEach(cleanup);
describe('milestone panel', () => {
  it('orders interview and response deadlines and hides completed interviews', async () => {
    const open = vi.fn();
    const record: CompanyRecord = {
      ...emptyCompanyInput(),
      id: 'a',
      order: 1,
      companyName: 'Alpha',
      interviewAt: '2026-12-10',
      interviewResult: 'รอสัมภาษณ์',
      offerDeadline: '2026-12-08',
    };
    const completed: CompanyRecord = {
      ...record,
      id: 'b',
      companyName: 'Beta',
      interviewResult: 'ผ่าน',
      offerDeadline: null,
    };
    render(<MilestonePanel records={[record, completed]} onOpen={open} />);
    const panel = screen
      .getByRole('heading', { name: 'นัดสัมภาษณ์และกำหนดตอบรับ' })
      .closest('section')!;
    const buttons = within(panel).getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveTextContent('ตอบรับข้อเสนอ');
    expect(buttons[1]).toHaveTextContent('สัมภาษณ์');
    await userEvent.click(buttons[0]);
    expect(open).toHaveBeenCalledWith(record);
  });
});
