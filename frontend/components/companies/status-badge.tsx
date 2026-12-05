'use client';

import { useState } from 'react';
import { Badge, type BadgeTone } from '@/frontend/components/ui/badge';
import { DropdownMenu } from '@/frontend/components/ui/dropdown-menu';
import { Icon } from '@/frontend/components/ui/icon';
import {
  userStatusValues,
  type AnnouncementStatus,
  type UserStatus,
} from '@/shared/types/company';

const announcementToneMap: Record<AnnouncementStatus, BadgeTone> = {
  เปิดรับ: 'success',
  Rolling: 'info',
  ยังไม่เปิดรอบ: 'warning',
  ปิดรับแล้ว: 'neutral',
  ไม่พบประกาศปัจจุบัน: 'neutral',
};

export function getUserStatusTone(status: UserStatus): BadgeTone {
  switch (status) {
    case 'รับแล้ว':
      return 'success';
    case 'ติดต่อแล้ว':
    case 'สมัครแล้ว รอการติดต่อ':
    case 'กำลังดำเนินการ':
      return 'info';
    case 'เลยช่วง':
      return 'warning';
    case 'ไม่รับ':
      return 'error';
    case 'ไม่มี':
    case null:
    default:
      return 'neutral';
  }
}

export function getUserStatusLabel(status: UserStatus): string {
  return status ?? 'ยังไม่สมัคร';
}

export function StatusBadge({ status }: { status: AnnouncementStatus }) {
  return <Badge tone={announcementToneMap[status]}>{status}</Badge>;
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge tone={getUserStatusTone(status)}>{getUserStatusLabel(status)}</Badge>
  );
}

const pillToneClasses: Record<BadgeTone, string> = {
  success: 'bg-status-success-bg text-on-status-success-bg',
  info: 'bg-status-info-bg text-on-status-info-bg',
  warning: 'bg-status-warning-bg text-on-status-warning-bg',
  neutral: 'bg-status-neutral-bg text-on-status-neutral-bg',
  error: 'bg-status-error-bg text-on-status-error-bg',
};

export interface InlineStatusDropdownProps {
  companyName: string;
  value: UserStatus;
  disabled?: boolean;
  saving?: boolean;
  size?: 'table' | 'card';
  onChange: (next: UserStatus) => void;
}

const STATUS_OPTIONS: readonly { value: UserStatus; label: string }[] = [
  { value: null, label: 'ยังไม่สมัคร' },
  ...userStatusValues.map((status) => ({ value: status, label: status })),
];

export function InlineStatusDropdown({
  companyName,
  value,
  disabled = false,
  saving = false,
  size = 'table',
  onChange,
}: InlineStatusDropdownProps) {
  const [open, setOpen] = useState(false);
  const tone = getUserStatusTone(value);
  const label = getUserStatusLabel(value);
  const minHeightClass = size === 'card' ? 'min-h-11 py-2' : 'min-h-8 py-1';

  return (
    <DropdownMenu
      open={open}
      onOpenChange={setOpen}
      align={size === 'card' ? 'right' : 'left'}
      widthClass="w-44"
      menuLabel={`เปลี่ยนสถานะสมัคร ${companyName}`}
      trigger={({ ref, onClick, ...aria }) => (
        <button
          ref={ref}
          type="button"
          disabled={disabled || saving}
          aria-label={`เปลี่ยนสถานะสมัคร ${companyName}: ${label}`}
          onClick={onClick}
          className={`inline-flex items-center gap-1 ${minHeightClass} px-3 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-all duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${pillToneClasses[tone]} ${open ? 'ring-2 ring-accent' : ''}`}
          {...aria}
        >
          <span>{saving ? 'กำลังบันทึก...' : label}</span>
          <Icon name="expand_more" size={16} />
        </button>
      )}
    >
      {STATUS_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.label}
            type="button"
            role="menuitemradio"
            aria-checked={selected}
            onClick={() => {
              setOpen(false);
              if (option.value !== value) {
                onChange(option.value);
              }
            }}
            className={`flex items-center justify-between px-3 py-2 rounded-[8px] text-left font-label text-label-md transition-colors duration-state-change cursor-pointer ${
              selected
                ? 'bg-surface-subtle text-accent'
                : 'text-text-primary hover:bg-surface-subtle'
            }`}
          >
            <span>{option.label}</span>
            {selected && <Icon name="check" size={16} />}
          </button>
        );
      })}
    </DropdownMenu>
  );
}
