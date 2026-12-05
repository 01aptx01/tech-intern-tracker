// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { CompareView } from '@/frontend/components/companies/compare-view';
import { emptyCompanyInput } from '@/shared/companies/mapper';
import type { CompanyRecord } from '@/shared/types/company';

const make = (name: string, amount: string, unit: string): CompanyRecord => ({
  ...emptyCompanyInput(),
  id: name,
  order: 1,
  companyName: name,
  allowanceAmount: amount,
  allowanceUnit: unit,
});
afterEach(cleanup);
describe('company comparison', () => {
  it('sorts and filters amounts only within the selected unit', async () => {
    const user = userEvent.setup();
    render(
      <CompareView
        records={[
          make('Alpha', '500', 'วัน'),
          make('Beta', '900', 'วัน'),
          make('Gamma', '20000', 'เดือน'),
        ]}
        onOpen={() => {}}
      />,
    );
    for (const name of ['Alpha', 'Beta', 'Gamma'])
      await user.click(screen.getByRole('checkbox', { name }));
    await user.selectOptions(screen.getByLabelText('เรียงตาม'), 'allowance');
    let table = screen.getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((x) => x.textContent),
    ).toEqual(['ข้อมูล', 'Beta', 'Alpha', 'Gamma']);
    await user.type(screen.getByLabelText('เบี้ยเลี้ยงขั้นต่ำ (บาท)'), '600');
    table = screen.getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((x) => x.textContent),
    ).toEqual(['ข้อมูล', 'Beta']);
    await user.selectOptions(
      screen.getByLabelText('หน่วยสำหรับเปรียบเทียบ'),
      'เดือน',
    );
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('columnheader')
        .map((x) => x.textContent),
    ).toEqual(['ข้อมูล', 'Gamma']);
  });
});
