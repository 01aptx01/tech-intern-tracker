export default function Loading() {
  return (
    <div
      className="min-h-screen flex bg-canvas text-text-primary"
      aria-live="polite"
    >
      <p className="sr-only">กำลังโหลดข้อมูล</p>
      <aside className="hidden lg:flex w-60 shrink-0 min-h-screen bg-surface border-r border-border p-6 flex-col gap-8">
        <div className="h-7 w-36 rounded-[8px] bg-surface-subtle animate-pulse" />
        <div className="flex flex-col gap-2">
          <div className="h-11 rounded-[8px] bg-surface-subtle animate-pulse" />
          <div className="h-11 rounded-[8px] bg-surface-subtle animate-pulse" />
          <div className="h-11 rounded-[8px] bg-surface-subtle animate-pulse" />
        </div>
      </aside>
      <main className="flex-1 px-4 pt-4 pb-24 lg:p-8 flex flex-col gap-6 lg:gap-8 max-w-[1200px]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-8 w-56 rounded-[8px] bg-surface-subtle animate-pulse" />
            <div className="h-4 w-72 rounded-[8px] bg-surface-subtle animate-pulse" />
          </div>
          <div className="h-11 w-28 rounded-[8px] bg-surface-subtle animate-pulse" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="p-4 rounded-[12px] bg-surface border border-border flex flex-col gap-2"
            >
              <div className="h-4 w-24 rounded bg-surface-subtle animate-pulse" />
              <div className="h-8 w-12 rounded bg-surface-subtle animate-pulse" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 rounded-[12px] bg-surface border border-border animate-pulse" />
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="h-44 rounded-[12px] bg-surface border border-border animate-pulse" />
            <div className="h-56 rounded-[12px] bg-surface border border-border animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  );
}
