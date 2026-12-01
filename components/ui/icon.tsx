import type { HTMLAttributes } from 'react';

export interface IconProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  size?: 16 | 18 | 20 | 22 | 24;
  label?: string;
}

const sizeClasses: Record<NonNullable<IconProps['size']>, string> = {
  16: 'text-[16px]',
  18: 'text-[18px]',
  20: 'text-[20px]',
  22: 'text-[22px]',
  24: 'text-[24px]',
};

export function Icon({
  name,
  size = 18,
  label,
  className = '',
  ...props
}: IconProps) {
  return (
    <span
      className={`material-symbols-outlined shrink-0 select-none ${sizeClasses[size]} ${className}`.trim()}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      {...props}
    >
      {name}
    </span>
  );
}
