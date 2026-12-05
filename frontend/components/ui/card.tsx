import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'article' | 'div';
  padding?: 'none' | 'base' | 'lg' | 'responsive';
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
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <Tag
      className={`rounded-[12px] bg-surface border border-border ${paddingClasses[padding]} ${className}`.trim()}
      {...props}
    >
      {children}
    </Tag>
  );
}
