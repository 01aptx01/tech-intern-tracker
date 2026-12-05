'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';
import { useDocumentScrollLock } from '@/frontend/hooks/use-document-scroll-lock';

export function ConflictDialog({
  draft,
  onReload,
  onClose,
  browserStorage = false,
}: {
  draft: unknown;
  onReload: () => void;
  onClose: () => void;
  browserStorage?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const primaryActionRef = useRef<HTMLButtonElement>(null);
  useDocumentScrollLock(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    const returnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    primaryActionRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="stitch-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="conflict-title"
      aria-describedby="conflict-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="w-full h-full flex items-center justify-center p-4 bg-text-primary/25 dark:bg-canvas/70">
        <div className="motion-enter w-full max-w-md p-6 rounded-[12px] bg-surface border border-border shadow-xl flex flex-col gap-4">
          <div className="flex items-center gap-2 text-on-status-warning-bg">
            <Icon name="warning" size={22} />
            <h2
              id="conflict-title"
              className="font-title text-title-lg text-text-primary"
            >
              แหล่งข้อมูลมีการเปลี่ยนแปลง
            </h2>
          </div>

          <p
            id="conflict-description"
            className="font-body text-body-md text-text-secondary"
          >
            ข้อมูลถูกแก้หลังจากที่หน้านี้โหลด ระบบจึงหยุดเพื่อไม่ให้เขียนทับข้อมูลล่าสุด
            {browserStorage
              ? ' คัดลอกข้อมูลที่กรอกไว้ แล้วโหลดข้อมูลล่าสุดเพื่อแก้ไขอีกครั้ง'
              : ' คุณสามารถเปรียบเทียบและเลือกค่าที่ต้องการได้ในหน้าการตั้งค่า'}
          </p>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              ref={primaryActionRef}
              variant="primary"
              size="sm"
              icon="refresh"
              onClick={onReload}
            >
              โหลดข้อมูลล่าสุด
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="content_copy"
              onClick={() =>
                void navigator.clipboard.writeText(
                  JSON.stringify(draft, null, 2),
                )
              }
            >
              คัดลอกข้อมูลที่กรอก
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              ยกเลิก
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
