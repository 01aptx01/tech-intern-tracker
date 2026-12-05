import { describe, expect, it } from 'vitest';
import { computeDiffFields } from '@/frontend/components/settings/excel-settings-view';
import { emptyCompanyInput } from '@/shared/companies/mapper';

describe('workbook conflict review', () => {
  it('shows differences in both new and existing supplementary fields', () => {
    const draft = {
      ...emptyCompanyInput(),
      companyName: 'Example',
      allowanceAmount: '500',
      jobDescriptionUrl: 'https://example.com/one',
      travelNotes: 'BTS',
    };
    const latestRecord = {
      ...draft,
      id: 'id',
      order: 1,
      allowanceAmount: '800',
      jobDescriptionUrl: 'https://example.com/two',
      travelNotes: 'MRT',
    };
    const fields = computeDiffFields({
      recordId: 'id',
      companyName: 'Example',
      draft,
      latestRecord,
    });
    expect(fields.map((field) => field.key)).toEqual(
      expect.arrayContaining([
        'allowanceAmount',
        'jobDescriptionUrl',
        'travelNotes',
      ]),
    );
  });
});
