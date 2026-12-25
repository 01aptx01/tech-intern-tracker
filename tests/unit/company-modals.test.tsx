// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { CompaniesClient } from '@/frontend/api/companies';
import { CompanyDetailModal } from '@/frontend/components/companies/company-detail-modal';
import { CompanyForm } from '@/frontend/components/companies/company-form';
import { DeleteConfirmModal } from '@/frontend/components/companies/delete-confirm-modal';
import { DashboardShell } from '@/frontend/components/dashboard/dashboard-shell';
import { ThemeProvider } from '@/frontend/components/providers/theme-provider';
import { emptyCompanyInput } from '@/shared/companies/mapper';
import type { CompanyRecord } from '@/shared/types/company';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

afterEach(cleanup);

function makeRecord(overrides: Partial<CompanyRecord> = {}): CompanyRecord {
  return {
    ...emptyCompanyInput(),
    id: 'f13e013f-cf8f-40a8-bcdd-df152fa0fd37',
    order: 1,
    companyName: 'Agoda',
    announcementStatus: 'เปิดรับ',
    applicationUrl: 'https://careersatagoda.com',
    ...overrides,
  };
}

describe('CompanyDetailModal', () => {
  it('renders read-only details, allows safe links, blocks javascript URLs, and handles actions', async () => {
    const user = userEvent.setup();
    const onToggleCompare = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onClose = vi.fn();

    const record = makeRecord({
      applicationUrl: 'https://careersatagoda.com',
      jobDescriptionUrl: 'javascript:alert(1)',
    });

    render(
      <CompanyDetailModal
        record={record}
        compared={false}
        onToggleCompare={onToggleCompare}
        onEdit={onEdit}
        onDelete={onDelete}
        onClose={onClose}
      />,
    );

    expect(
      screen.getByRole('link', { name: /careersatagoda\.com/ }),
    ).toHaveAttribute('href', 'https://careersatagoda.com');
    expect(
      screen.queryByRole('link', { name: /Job Description/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ เพิ่มเข้าเทียบ' }));
    expect(onToggleCompare).toHaveBeenCalledWith(record.id);

    await user.click(screen.getByRole('button', { name: 'แก้ไขข้อมูล' }));
    expect(onEdit).toHaveBeenCalledWith(record);

    await user.click(screen.getByRole('button', { name: 'ลบ' }));
    expect(onDelete).toHaveBeenCalledWith(record);

    const closeButtons = screen.getAllByRole('button', { name: 'ปิด' });
    await user.click(closeButtons[closeButtons.length - 1]);
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('DeleteConfirmModal', () => {
  it('keeps confirm disabled until exact company name is typed', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn(async () => undefined);

    render(
      <DeleteConfirmModal
        companyName="LINE MAN Wongnai"
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    const confirmButton = screen.getByRole('button', {
      name: 'ลบรายการนี้อย่างถาวร',
    });
    expect(confirmButton).toBeDisabled();

    const input = screen.getByRole('textbox', {
      name: 'พิมพ์ LINE MAN Wongnai เพื่อยืนยันการลบ',
    });
    await user.type(input, 'LINE MAN');
    expect(confirmButton).toBeDisabled();

    await user.type(input, ' Wongnai');
    expect(confirmButton).toBeEnabled();
    await user.click(confirmButton);
    expect(onConfirm).toHaveBeenCalledWith('LINE MAN Wongnai');
  });
});

describe('CompanyForm security guard', () => {
  it('does not render clickable anchor links for non-http(s) applicationUrl values', async () => {
    const record = makeRecord({
      applicationUrl: 'javascript:alert(1)',
    });

    render(
      <CompanyForm
        record={record}
        initialValues={{ ...emptyCompanyInput(), companyName: 'Agoda', applicationUrl: 'javascript:alert(1)' }}
        busy={false}
        serverError={null}
        locked={false}
        mutationsDisabled={false}
        onSubmit={vi.fn(async () => undefined)}
        onDelete={vi.fn(async () => undefined)}
        onDraftChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('link', { name: 'เปิดหน้าสมัครงาน' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'เปิดลิงก์สมัคร' }),
    ).not.toBeInTheDocument();
  });
});

describe('DashboardShell cloud delete from detail modal', () => {
  it('passes active snapshot version when deleting directly from CompanyDetailModal', async () => {
    const user = userEvent.setup();
    const record = makeRecord();
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 15_000 } },
    });
    const initialData = {
      data: { records: [record], total: 1, syncStatus: 'synced' as const },
      meta: { version: 'v42', lastModifiedAt: new Date().toISOString() },
    };
    const companies: CompaniesClient = {
      fetchCompanies: vi.fn(async () => initialData),
      createCompany: vi.fn(),
      patchCompany: vi.fn(),
      removeCompany: vi.fn(async () => ({
        data: { records: [], total: 0 },
        meta: { version: 'v43', lastModifiedAt: new Date().toISOString() },
      })),
    };

    render(
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <DashboardShell
            initialTab="companies"
            initialData={initialData}
            site={{
              client: companies,
              storage: 'cloud',
              settings: null,
              accountControls: null,
            }}
          />
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await user.click(
      screen.getByRole('heading', { name: 'Agoda' }).closest('button')!,
    );
    await user.click(screen.getByRole('button', { name: 'ลบ' }));
    await user.type(
      screen.getByRole('textbox', { name: 'พิมพ์ Agoda เพื่อยืนยันการลบ' }),
      'Agoda',
    );
    await user.click(
      screen.getByRole('button', { name: 'ลบรายการนี้อย่างถาวร' }),
    );

    await waitFor(() =>
      expect(companies.removeCompany).toHaveBeenCalledWith(
        record.id,
        'v42',
        'Agoda',
      ),
    );
  });
});
