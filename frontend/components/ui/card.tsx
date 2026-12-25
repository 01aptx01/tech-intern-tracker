import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'article' | 'div';
  padding?: 'none' | 'base' | 'lg' | 'responsive';
  highlighted?: boolean;
  interactive?: boolean;
  children: ReactNode;
}

const paddingClasses: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  base: 'p-4',
  lg: 'p-6',
  responsive: 'p-4 lg:p-6',
};

export function Card({
  as: Tag = 'section',
  padding = 'base',
  highlighted = false,
  interactive = false,
  className = '',
  children,
  ...props
}: CardProps) {
  const borderClass = highlighted
    ? 'border-accent'
    : interactive
      ? 'border-border hover:border-accent/60 transition-colors duration-state-change'
      : 'border-border';
  return (
    <Tag
      className={`rounded-[16px] bg-surface border ${borderClass} ${paddingClasses[padding]} ${className}`.trim()}
      {...props}
    >
      {children}
    </Tag>
  );
}
