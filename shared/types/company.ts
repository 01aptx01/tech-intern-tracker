export const announcementStatuses = [
  'เปิดรับ',
  'Rolling',
  'ยังไม่เปิดรอบ',
  'ปิดรับแล้ว',
  'ไม่พบประกาศปัจจุบัน',
] as const;

export const evidenceLevels = ['A', 'B', 'C'] as const;
export const userStatusValues = [
  'ไม่รับ',
  'ติดต่อแล้ว',
  'สมัครแล้ว รอการติดต่อ',
  'กำลังดำเนินการ',
  'รับแล้ว',
  'เลยช่วง',
  'ไม่มี',
] as const;

export const interviewResultValues = [
  'รอสัมภาษณ์',
  'รอผล',
  'ผ่าน',
  'ไม่ผ่าน',
  'ยกเลิก',
] as const;

export type AnnouncementStatus = (typeof announcementStatuses)[number];
export type EvidenceLevel = (typeof evidenceLevels)[number];
export type UserStatus = (typeof userStatusValues)[number] | null;

export interface CompanyRecord {
  id: string;
  order: number;
  companyName: string;
  fullCompanyName: string | null;
  business: string | null;
  techRoles: string[];
  thailandLocation: string | null;
  workMode: string | null;
  contact: string | null;
  applicationUrl: string | null;
  announcementStatus: AnnouncementStatus;
  applicationWindow: string | null;
  applicationDeadline: string | null;
  internshipPeriod: string | null;
  programTypes: string[];
  openPrograms: string[];
  qualificationsNotes: string | null;
  primarySourceUrl: string | null;
  secondarySourceUrl: string | null;
  verifiedAt: string | null;
  evidenceLevel: EvidenceLevel;
  userStatus: UserStatus;
  contactedAt: string | null;
  followUpAt: string | null;
  personalNotes: string | null;
  appliedAt: string | null;
  interviewAt: string | null;
  interviewResult: string | null;
  interviewDetails: string | null;
  offerDeadline: string | null;
  nextAction: string | null;

  interestedPositions: string | null;
  appliedPositions: string | null;
  travelNotes: string | null;
  allowance: string | null;
  allowanceAmount: string | null;
  allowanceUnit: string | null;
  jobDescriptionUrl: string | null;
  companyPageUrl: string | null;
  companyWebsiteUrl: string | null;
  phone: string | null;
  email: string | null;
}

export type CompanyInput = Omit<CompanyRecord, 'id' | 'order'>;

export type SourceType = 'excel' | 'google';

export interface WorkbookSnapshot {
  records: CompanyRecord[];
  version: string;
  lastModifiedAt: string;
  total: number;
  sourceFileName: string;
  sourceType?: SourceType;
  sourceUrl?: string;
  lastBackupAt?: string | null;
  syncStatus: 'synced' | 'reading' | 'writing' | 'locked' | 'error';
  errorMessage?: string;
}
