'use client';

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

export interface DropdownMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: (props: {
    ref: React.RefObject<HTMLButtonElement | null>;
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'menu';
  }) => ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
  menuLabel?: string;
}

export function DropdownMenu({
  open,
  onOpenChange,
  trigger,
  children,
  align = 'left',
  widthClass = 'w-44',
  menuLabel,
}: DropdownMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const menuWidth = menuRef.current?.offsetWidth ?? 176;
      const menuHeight = menuRef.current?.offsetHeight ?? 200;

      let left = align === 'right' ? rect.right - menuWidth : rect.left;
      const maxLeft = window.innerWidth - menuWidth - 12;
      left = Math.max(12, Math.min(left, maxLeft));

      let top = rect.bottom + 6;
      if (top + menuHeight > window.innerHeight - 12 && rect.top - menuHeight - 6 > 12) {
        top = rect.top - menuHeight - 6;
      }

      setCoords({ top, left });
    };

    updatePosition();
    const frame = window.requestAnimationFrame(updatePosition);

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        onOpenChange(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, align, onOpenChange]);

  const menuNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            tabIndex={-1}
            aria-label={menuLabel}
            style={{
              position: 'fixed',
              top: coords?.top ?? -9999,
              left: coords?.left ?? -9999,
              visibility: coords ? 'visible' : 'hidden',
            }}
            className={`motion-popover z-50 ${widthClass} p-1 rounded-[12px] bg-surface border border-border shadow-lg flex flex-col gap-1`}
          >
            {children}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {trigger({
        ref: triggerRef,
        onClick: (event) => {
          event.stopPropagation();
          onOpenChange(!open);
        },
        'aria-expanded': open,
        'aria-haspopup': 'menu',
      })}
      {menuNode}
    </>
  );
}
