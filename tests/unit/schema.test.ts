import { describe, expect, it } from 'vitest';
import { companyInputSchema } from '@/shared/companies/schema';
import { emptyCompanyInput } from '@/shared/companies/mapper';

describe('company schema', () => {
  it('accepts a complete empty-safe record', () =>
    expect(
      companyInputSchema.safeParse({
        ...emptyCompanyInput(),
        companyName: 'Example',
      }).success,
    ).toBe(true));
  it('validates allowance amount and unit', () => {
    const base = { ...emptyCompanyInput(), companyName: 'Example' };
    expect(
      companyInputSchema.safeParse({
        ...base,
        allowanceAmount: '500.50',
        allowanceUnit: 'วัน',
      }).success,
    ).toBe(true);
    expect(
      companyInputSchema.safeParse({ ...base, allowanceAmount: '-1' }).success,
    ).toBe(false);
    expect(
      companyInputSchema.safeParse({ ...base, allowanceUnit: 'ปี' }).success,
    ).toBe(false);
  });
  it('rejects nonexistent dates and accepts leap days', () => {
    const base = { ...emptyCompanyInput(), companyName: 'Example' };
    expect(
      companyInputSchema.safeParse({ ...base, interviewAt: '2026-02-31' })
        .success,
    ).toBe(false);
    expect(
      companyInputSchema.safeParse({ ...base, interviewAt: '2028-02-29' })
        .success,
    ).toBe(true);
  });
  it('rejects non-http URLs', () =>
    expect(
      companyInputSchema.safeParse({
        ...emptyCompanyInput(),
        companyName: 'Example',
        applicationUrl: 'javascript:alert(1)',
      }).success,
    ).toBe(false));
  it('turns empty optional fields into null', () =>
    expect(
      companyInputSchema.parse({
        ...emptyCompanyInput(),
        companyName: 'Example',
        applicationUrl: '',
      }).applicationUrl,
    ).toBeNull());
});
