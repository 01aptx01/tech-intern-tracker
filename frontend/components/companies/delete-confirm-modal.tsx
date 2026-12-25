'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';
import { useDocumentScrollLock } from '@/frontend/hooks/use-document-scroll-lock';

export interface DeleteConfirmModalProps {
  companyName: string;
  busy?: boolean;
  mutationsDisabled?: boolean;
  onConfirm: (confirmationName: string) => Promise<void>;
  onClose: () => void;
}

export function DeleteConfirmModal({
  companyName,
  busy = false,
  mutationsDisabled = false,
  onConfirm,
  onClose,
}: DeleteConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [confirmationName, setConfirmationName] = useState('');

  useDocumentScrollLock(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    const returnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    inputRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, []);

  const unlocked = confirmationName === companyName;

  return (
    <dialog
      ref={dialogRef}
      className="stitch-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="relative w-full h-full flex items-center justify-center p-4">
        <button
          type="button"
          tabIndex={-1}
          aria-label="ปิดหน้าต่างยืนยันการลบ"
          onClick={() => !busy && onClose()}
          className="motion-scrim fixed inset-0 bg-text-primary/25 dark:bg-canvas/75 cursor-default border-0 p-0"
        />

        <div className="relative z-10 animate-modal-enter w-full max-w-[520px] rounded-[20px] bg-surface border border-danger/40 shadow-2xl p-6 sm:p-7 flex flex-col gap-5">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="w-11 h-11 rounded-[12px] bg-status-error-bg text-on-status-error-bg inline-flex items-center justify-center shrink-0"
            >
              <Icon name="priority_high" size={24} />
            </span>
            <div className="flex flex-col gap-1 min-w-0">
              <h1
                id="delete-modal-title"
                className="font-title text-[20px] leading-[26px] font-semibold text-text-primary break-words"
              >
                ยืนยันการลบบริษัท &ldquo;{companyName}&rdquo;?
              </h1>
              <p className="font-label text-label-sm text-text-secondary">
                WCAG 3.3.4 · ระบบจะสร้างไฟล์สำรองอัตโนมัติก่อนลบ (สำหรับ Excel)
              </p>
            </div>
          </div>

          <p className="font-body text-body-md text-text-secondary">
            รายการนี้จะถูกลบออกจากตารางติดตามและแหล่งข้อมูลที่เชื่อมต่อทันที กรุณาพิมพ์ชื่อบริษัทให้ตรงกันเพื่อยืนยันการลบ:
          </p>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-status-error-bg">
              พิมพ์ {companyName} เพื่อยืนยันการลบ
            </span>
            <input
              ref={inputRef}
              type="text"
              value={confirmationName}
              onChange={(event) => setConfirmationName(event.target.value)}
              autoComplete="off"
              placeholder={companyName}
              className="w-full min-h-12 px-3.5 rounded-[10px] border border-danger bg-canvas text-body-md text-text-primary focus:outline-none focus:ring-2 focus:ring-danger/40"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              variant="secondary"
              size="md"
              disabled={busy}
              onClick={onClose}
              className="w-full"
            >
              ยกเลิก
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={busy || mutationsDisabled || !unlocked}
              onClick={() => void onConfirm(confirmationName)}
              className="w-full"
            >
              {busy ? 'กำลังลบ...' : 'ลบรายการนี้อย่างถาวร'}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
