import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Icon } from './icon';

const baseControlClass =
  'w-full min-h-11 rounded-[8px] border bg-surface text-body-md text-text-primary placeholder:text-text-secondary transition-colors duration-state-change focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent';

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: string;
  hasError?: boolean;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput(
    { leadingIcon, hasError = false, className = '', ...props },
    ref,
  ) {
    const borderClass = hasError
      ? 'border-danger ring-1 ring-danger'
      : 'border-border';
    if (leadingIcon) {
      return (
        <span className="relative flex items-center w-full">
          <Icon
            name={leadingIcon}
            size={20}
            className="text-text-secondary absolute left-3 pointer-events-none"
          />
          <input
            ref={ref}
            className={`${baseControlClass} pl-10 pr-3 ${borderClass} ${className}`.trim()}
            {...props}
          />
        </span>
      );
    }
    return (
      <input
        ref={ref}
        className={`${baseControlClass} px-3 ${borderClass} ${className}`.trim()}
        {...props}
      />
    );
  },
);

export interface SelectInputProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  compact?: boolean;
}

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  function SelectInput(
    { hasError = false, compact = false, className = '', children, ...props },
    ref,
  ) {
    const borderClass = hasError
      ? 'border-danger ring-1 ring-danger'
      : 'border-border';
    const textClass = compact
      ? 'font-label text-label-md'
      : 'font-body text-body-md';
    return (
      <select
        ref={ref}
        className={`stitch-select ${compact ? 'stitch-select-compact' : 'px-3'} min-h-11 rounded-[8px] border bg-surface text-text-primary cursor-pointer transition-colors duration-state-change focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent ${textClass} ${borderClass} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
    );
  },
);

export interface TextareaInputProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const TextareaInput = forwardRef<
  HTMLTextAreaElement,
  TextareaInputProps
>(function TextareaInput({ hasError = false, className = '', ...props }, ref) {
  const borderClass = hasError
    ? 'border-danger ring-1 ring-danger'
    : 'border-border';
  return (
    <textarea
      ref={ref}
      className={`w-full p-3 rounded-[8px] border bg-surface text-body-md text-text-primary placeholder:text-text-secondary transition-colors duration-state-change focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent ${borderClass} ${className}`.trim()}
      {...props}
    />
  );
});

export interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  errorId?: string;
  labelTone?: 'primary' | 'secondary';
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  required,
  hint,
  error,
  errorId,
  labelTone = 'primary',
  className = '',
  children,
}: FormFieldProps) {
  const labelColor =
    labelTone === 'secondary' ? 'text-text-secondary' : 'text-text-primary';
  return (
    <label className={`flex flex-col gap-1 ${className}`.trim()}>
      <span className={`font-label text-label-md ${labelColor}`}>
        {label}
        {required && (
          <>
            <span className="text-danger" aria-hidden="true">
              {' '}
              *
            </span>
            <span className="sr-only"> จำเป็น</span>
          </>
        )}
        {hint && (
          <span className="ml-1.5 font-label text-label-sm text-text-secondary">
            {hint}
          </span>
        )}
      </span>
      {children}
      {error && (
        <span id={errorId} className="font-label text-label-sm text-danger">
          {error}
        </span>
      )}
    </label>
  );
}
