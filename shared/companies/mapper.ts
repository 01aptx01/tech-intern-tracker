import type { CompanyInput, CompanyRecord } from '@/shared/types/company';

export const emptyCompanyInput = (): CompanyInput => ({
  companyName: '',
  fullCompanyName: null,
  business: null,
  techRoles: [],
  thailandLocation: null,
  workMode: null,
  contact: null,
  applicationUrl: null,
  announcementStatus: 'ไม่พบประกาศปัจจุบัน',
  applicationWindow: null,
  applicationDeadline: null,
  internshipPeriod: null,
  programTypes: [],
  openPrograms: [],
  qualificationsNotes: null,
  primarySourceUrl: null,
  secondarySourceUrl: null,
  verifiedAt: null,
  evidenceLevel: 'C',
  userStatus: null,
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
});

export function recordToInput(record: CompanyRecord): CompanyInput {
  const { id: _id, order: _order, ...input } = record;
  return input;
}
