import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';

export function FileLockAlert({
  onRetry,
  busy,
}: {
  onRetry: () => void;
  busy: boolean;
}) {
  return (
    <div
      role="alert"
      className="p-4 rounded-[12px] bg-status-error-bg border border-danger/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4"
    >
      <div className="flex items-start sm:items-center gap-3">
        <Icon
          name="lock"
          size={22}
          className="text-on-status-error-bg mt-0.5 sm:mt-0"
        />
        <div className="flex flex-col">
          <span className="font-label text-label-lg text-on-status-error-bg">
            ยังเขียนการเปลี่ยนแปลงลง Excel ไม่สำเร็จ
          </span>
          <span className="font-label text-label-md text-on-status-error-bg/80">
            ไฟล์ถูกเปิดใช้งานอยู่ในโปรแกรมอื่น กรุณาปิดไฟล์แล้วลองใหม่อีกครั้ง
          </span>
        </div>
      </div>
      <Button
        variant="danger"
        size="sm"
        icon="refresh"
        onClick={onRetry}
        disabled={busy}
        className="w-full sm:w-auto shrink-0"
      >
        ลองอีกครั้ง
      </Button>
    </div>
  );
}
