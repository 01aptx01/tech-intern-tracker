import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './icon';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'danger-icon' | 'ghost';
export type ButtonSize = 'md' | 'sm' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: string;
  iconSize?: 16 | 18 | 20 | 22;
  trailingIcon?: string;
  children?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-on-accent hover:opacity-90 disabled:bg-surface-subtle disabled:text-text-secondary disabled:border disabled:border-border disabled:opacity-100',
  secondary:
    'bg-surface border border-border text-text-primary hover:bg-surface-subtle disabled:opacity-50',
  danger:
    'bg-danger text-on-danger hover:opacity-90 disabled:opacity-50',
  'danger-icon':
    'bg-surface border border-border text-danger hover:bg-status-error-bg disabled:opacity-50',
  ghost:
    'bg-transparent text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-50',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 text-label-lg gap-2',
  sm: 'min-h-11 px-3 text-label-md gap-1.5',
  icon: 'w-11 h-11 p-0 justify-center',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    icon,
    iconSize = 18,
    trailingIcon,
    className = '',
    type = 'button',
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`motion-press inline-flex items-center justify-center rounded-[10px] font-label transition-[background-color,border-color,color,opacity,scale] duration-state-change ease-state-change cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${variantClasses[variant]} ${sizeClasses[size]} ${className}`.trim()}
      {...props}
    >
      {icon && <Icon name={icon} size={iconSize} />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size={iconSize} />}
    </button>
  );
});
