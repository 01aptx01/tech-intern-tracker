import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeTone = 'success' | 'info' | 'warning' | 'neutral' | 'error';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

const toneClasses: Record<BadgeTone, string> = {
  success: 'bg-status-success-bg text-on-status-success-bg',
  info: 'bg-status-info-bg text-on-status-info-bg',
  warning: 'bg-status-warning-bg text-on-status-warning-bg',
  neutral: 'bg-status-neutral-bg text-on-status-neutral-bg',
  error: 'bg-status-error-bg text-on-status-error-bg',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${toneClasses[tone]} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}
