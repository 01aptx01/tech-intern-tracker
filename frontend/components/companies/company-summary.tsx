import { announcementWarnings } from '@/shared/companies/analytics';
import { formatThaiShortDate } from '@/frontend/companies/format';
import type { CompanyRecord } from '@/shared/types/company';

export function CompanySummary({ record }: { record: CompanyRecord }) {
  const warnings = announcementWarnings(record);
  return (
    <div className="flex flex-col gap-1 whitespace-normal font-label text-label-sm text-text-secondary mt-1 max-w-72">
      <span>
        {record.thailandLocation || 'ไม่ระบุที่ตั้ง'}
        {record.travelNotes ? ` · ${record.travelNotes}` : ''}
      </span>
      <span>
        {record.allowanceAmount !== null
          ? `${Number(record.allowanceAmount).toLocaleString('th-TH')} บาท${record.allowanceUnit ? `/${record.allowanceUnit}` : ' (ไม่ระบุหน่วย)'}`
          : record.allowance || 'ไม่ระบุเบี้ยเลี้ยง'}
      </span>
      {record.nextAction && <span>งานถัดไป: {record.nextAction}</span>}
      {record.interviewAt && (
        <span>
          สัมภาษณ์: {formatThaiShortDate(record.interviewAt)}
          {record.interviewResult ? ` · ${record.interviewResult}` : ''}
        </span>
      )}
      {record.offerDeadline && (
        <span>ตอบรับภายใน: {formatThaiShortDate(record.offerDeadline)}</span>
      )}
      <span>
        ตรวจล่าสุด {formatThaiShortDate(record.verifiedAt)}
        {warnings.length > 0 && (
          <span className="text-on-status-warning-bg">
            {' '}
            · {warnings.join(' · ')}
          </span>
        )}
      </span>
      <span className="flex flex-wrap gap-x-3">
        {record.applicationUrl && (
          <a
            className="text-accent underline"
            href={record.applicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`สมัคร ${record.companyName}`}
          >
            สมัคร
          </a>
        )}
        {record.jobDescriptionUrl && (
          <a
            className="text-accent underline"
            href={record.jobDescriptionUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`รายละเอียดงาน ${record.companyName}`}
          >
            รายละเอียดงาน
          </a>
        )}
        {record.companyWebsiteUrl && (
          <a
            className="text-accent underline"
            href={record.companyWebsiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`เว็บไซต์ ${record.companyName}`}
          >
            เว็บไซต์
          </a>
        )}
        {record.companyPageUrl && (
          <a
            className="text-accent underline"
            href={record.companyPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`หน้าเพจ ${record.companyName}`}
          >
            หน้าเพจ
          </a>
        )}
        {record.phone && /^[+\d() .-]+$/.test(record.phone) && (
          <a
            className="text-accent underline"
            href={`tel:${record.phone}`}
            aria-label={`โทร ${record.companyName}`}
          >
            โทร
          </a>
        )}
        {record.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email) && (
          <a
            className="text-accent underline"
            href={`mailto:${record.email}`}
            aria-label={`อีเมล ${record.companyName}`}
          >
            อีเมล
          </a>
        )}
      </span>
    </div>
  );
}
