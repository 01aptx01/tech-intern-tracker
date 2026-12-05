'use client';

import { useEffect } from 'react';
import { Icon } from './icon';

export interface ToastProps {
  message: string;
  kind: 'success' | 'error';
  onClose: () => void;
  actionLabel?: string;
  onAction?: () => void;
  autoHideMs?: number;
}

export function Toast({
  message,
  kind,
  onClose,
  actionLabel,
  onAction,
  autoHideMs = 4500,
}: ToastProps) {
  useEffect(() => {
    if (!autoHideMs) return;
    const timer = window.setTimeout(onClose, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [message, kind, autoHideMs, onClose]);

  return (
    <output
      aria-live="polite"
      aria-atomic="true"
      className="motion-enter fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 max-w-[calc(100vw-32px)] sm:max-w-md p-3 rounded-[8px] bg-text-primary text-surface shadow-md flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon
          name={kind === 'success' ? 'check_circle' : 'error'}
          size={18}
          className={
            kind === 'success'
              ? 'text-accent dark:text-[#146356]'
              : 'text-danger dark:text-[#B91C1C]'
          }
        />
        <span className="font-label text-label-md truncate">{message}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="font-label text-label-md text-[#86D9C5] dark:text-[#146356] hover:underline cursor-pointer"
          >
            {actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดข้อความ"
          className="inline-flex items-center justify-center w-7 h-7 rounded hover:opacity-80 cursor-pointer"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </output>
  );
}
