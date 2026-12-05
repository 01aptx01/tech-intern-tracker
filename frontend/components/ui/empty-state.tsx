import type { ReactNode } from 'react';
import { Icon } from './icon';

export interface EmptyStateProps {
  icon: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`p-6 rounded-[12px] border border-border bg-surface flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`.trim()}
    >
      <div className="flex items-center gap-3">
        <Icon name={icon} size={24} className="text-text-secondary" />
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-lg text-text-primary">
            {title}
          </span>
          {description && (
            <span className="font-label text-label-sm text-text-secondary">
              {description}
            </span>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
