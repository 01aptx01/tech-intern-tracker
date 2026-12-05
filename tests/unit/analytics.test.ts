import { describe, expect, it } from 'vitest';
import {
  announcementWarnings,
  followUpGroup,
  categoriesFor,
  countCompaniesByRole,
  daysUntil,
} from '@/shared/companies/analytics';
import type { CompanyRecord } from '@/shared/types/company';

const record: CompanyRecord = {
  id: '5fc69a3f-00ef-4d7f-b0b4-62169972867d',
  order: 1,
  companyName: 'Example',
  fullCompanyName: 'Example Company Limited',
  business: null,
  techRoles: ['Software Engineer', 'Data Engineer', 'DevOps'],
  thailandLocation: null,
  workMode: null,
  contact: null,
  applicationUrl: null,
  announcementStatus: 'เปิดรับ',
  applicationWindow: null,
  applicationDeadline: '2026-09-10',
  internshipPeriod: null,
  programTypes: [],
  openPrograms: ['Tech Internship'],
  qualificationsNotes: null,
  primarySourceUrl: null,
  secondarySourceUrl: null,
  verifiedAt: null,
  evidenceLevel: 'A',
  userStatus: 'กำลังดำเนินการ',
  contactedAt: null,
  followUpAt: null,
  personalNotes: null,
  appliedAt: null,
  interviewAt: null,
  interviewResult: null,
  interviewDetails: null,
  offerDeadline: null,
  nextAction: null,
  interestedPositions: null,
  appliedPositions: null,
  travelNotes: null,
  allowance: null,
  allowanceAmount: null,
  allowanceUnit: null,
  jobDescriptionUrl: null,
  companyPageUrl: null,
  companyWebsiteUrl: null,
  phone: null,
  email: null,
};
describe('analytics', () => {
  it('classifies roles into all applicable groups', () =>
    expect(categoriesFor(record)).toEqual(
      expect.arrayContaining(['SWE', 'AI/Data', 'DevOps/Cloud']),
    ));
  it('counts saved role names once per company and sorts by count', () => {
    expect(
      countCompaniesByRole([
        { ...record, techRoles: ['งานระบบฝังตัว', 'Data Engineer'] },
        { ...record, techRoles: ['Data Engineer', 'Data Engineer', 'AI/Data'] },
        { ...record, techRoles: [] },
      ]),
    ).toEqual([
      { role: 'Data Engineer', count: 2 },
      { role: 'งานระบบฝังตัว', count: 1 },
      { role: 'AI/Data', count: 1 },
    ]);
    expect(countCompaniesByRole([{ ...record, techRoles: [] }])).toEqual([]);
  });
  it('uses the Bangkok calendar date around midnight', () => {
    expect(daysUntil('2026-09-04', new Date('2026-09-03T17:05:00Z'))).toBe(0);
  });
  it('groups due follow-ups in Bangkok and excludes completed outcomes', () => {
    const now = new Date('2026-09-03T17:05:00Z');
    expect(followUpGroup({ ...record, followUpAt: '2026-09-03' }, now)).toBe(
      'overdue',
    );
    expect(followUpGroup({ ...record, followUpAt: '2026-09-04' }, now)).toBe(
      'today',
    );
    expect(followUpGroup({ ...record, followUpAt: '2026-09-11' }, now)).toBe(
      'upcoming',
    );
    expect(
      followUpGroup({ ...record, followUpAt: '2026-09-12' }, now),
    ).toBeNull();
    expect(
      followUpGroup(
        { ...record, followUpAt: '2026-09-04', userStatus: 'ไม่รับ' },
        now,
      ),
    ).toBeNull();
  });
  it('flags stale or unknown verification and inconsistent open deadlines', () => {
    const now = new Date('2026-09-04T05:00:00Z');
    expect(
      announcementWarnings(
        { ...record, verifiedAt: null, applicationDeadline: '2026-09-03' },
        now,
      ),
    ).toEqual(['ยังไม่ระบุวันที่ตรวจ', 'เลยวันปิดรับแล้ว ตรวจสถานะอีกครั้ง']);
    expect(
      announcementWarnings(
        {
          ...record,
          verifiedAt: '2026-08-05',
          applicationDeadline: '2026-09-04',
        },
        now,
      ),
    ).toEqual([]);
    expect(
      announcementWarnings(
        { ...record, verifiedAt: '2026-08-04', announcementStatus: 'ปิดรับแล้ว' },
        now,
      ),
    ).toEqual(['ตรวจล่าสุดเกิน 30 วัน']);
  });
  it('handles missing deadlines', () => expect(daysUntil(null)).toBeNull());
});
