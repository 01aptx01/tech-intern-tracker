import { daysUntil } from '@/shared/companies/analytics';

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

/**
 * Formats an ISO date-only string ("YYYY-MM-DD") to Thai short Buddhist Era format, e.g. "4 ธ.ค. 69".
 */
export function formatThaiShortDate(dateOnly: string | null | undefined): string {
  if (!dateOnly) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateOnly);
  if (!match) return dateOnly;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return dateOnly;
  const beShortYear = (year + 543) % 100;
  return `${day} ${THAI_SHORT_MONTHS[month - 1]} ${String(beShortYear).padStart(2, '0')}`;
}

/**
 * Formats an ISO timestamp into Thai short date + HH:mm (Bangkok time), e.g. "1 ธ.ค. 69, 14:20".
 */
export function formatThaiDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const year = Number(get('year'));
  const month = Number(get('month'));
  const day = Number(get('day'));
  const hour = get('hour');
  const minute = get('minute');
  if (!year || !month || !day) return '—';
  const beShortYear = (year + 543) % 100;
  return `${day} ${THAI_SHORT_MONTHS[month - 1]} ${String(beShortYear).padStart(2, '0')}, ${hour}:${minute}`;
}

/**
 * Formats an ISO timestamp into HH:mm (Bangkok time), e.g. "14:20".
 */
export function formatThaiTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok',
  });
}

export type DeadlineTone = 'error' | 'warning' | 'neutral';

export function formatDeadlineCountdown(
  dateOnly: string | null | undefined,
  today?: Date,
): { text: string; days: number; tone: DeadlineTone } | null {
  if (!dateOnly) return null;
  const days = daysUntil(dateOnly, today);
  if (days === null) return null;
  if (days < 0) {
    return {
      text: `เกินกำหนด ${Math.abs(days)} วัน`,
      days,
      tone: 'error',
    };
  }
  if (days === 0) {
    return {
      text: 'ปิดรับวันนี้',
      days,
      tone: 'warning',
    };
  }
  return {
    text: `เหลือ ${days} วัน`,
    days,
    tone: days <= 7 ? 'warning' : 'neutral',
  };
}
