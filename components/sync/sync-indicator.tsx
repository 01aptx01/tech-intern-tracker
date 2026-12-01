'use client';

import { Icon } from '@/components/ui/icon';
import { useHydrated } from '@/hooks/use-hydrated';
import type { WorkbookSnapshot } from '@/types/company';

type Props = {
  status: WorkbookSnapshot['syncStatus'];
  lastCheckedAt: string;
  fileModifiedAt: string;
  onSync: () => void;
};

export function SyncIndicator({
  status,
  lastCheckedAt,
  fileModifiedAt,
  onSync,
}: Props) {
  const hydrated = useHydrated();
  const value =
    status === 'error'
      ? {
          icon: 'error',
          label: 'ซิงก์มีปัญหา',
          className: 'bg-status-error-bg text-on-status-error-bg border-danger/30',
        }
      : status === 'locked'
        ? {
            icon: 'lock',
            label: 'Excel ถูกล็อก',
            className:
              'bg-status-warning-bg text-on-status-warning-bg border-on-status-warning-bg/30',
          }
        : status === 'reading' || status === 'writing'
          ? {
              icon: 'sync',
              label: 'กำลังตรวจ Excel',
              className:
                'bg-status-warning-bg text-on-status-warning-bg border-on-status-warning-bg/30',
            }
          : {
              icon: 'check_circle',
              label: 'ซิงก์อัตโนมัติ',
              className:
                'bg-status-success-bg text-on-status-success-bg border-on-status-success-bg/30',
            };

  const checkedTime = hydrated
    ? new Date(lastCheckedAt).toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Bangkok',
      })
    : null;

  const fileTime = new Date(fileModifiedAt).toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Bangkok',
  });

  return (
    <button
      type="button"
      className={`min-h-11 px-3 inline-flex items-center gap-2 rounded-full border font-label text-label-sm transition-colors duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${value.className}`}
      onClick={onSync}
      disabled={status === 'reading' || status === 'writing'}
      aria-label={`ซิงก์ข้อมูลตอนนี้: ${value.label}`}
      title={`คลิกเพื่อตรวจตอนนี้ · ไฟล์ Excel แก้ไขล่าสุด ${fileTime}`}
    >
      <Icon
        name={value.icon}
        size={16}
        className={
          status === 'reading' || status === 'writing' ? 'spin' : undefined
        }
      />
      <span aria-live="polite">{value.label}</span>
      <span className="opacity-80 tabular-nums">
        {checkedTime ? `ตรวจ ${checkedTime}` : 'ตรวจล่าสุด'}
      </span>
    </button>
  );
}
