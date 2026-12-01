'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { CompanyDirectory } from '@/components/companies/company-directory';
import { CompanyForm } from '@/components/companies/company-form';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import type { AppTab } from '@/components/layout/navigation-types';
import {
  ExcelSettingsView,
  type ConflictState,
} from '@/components/settings/excel-settings-view';
import { ConflictDialog } from '@/components/sync/conflict-dialog';
import { FileLockAlert } from '@/components/sync/file-lock-alert';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Toast } from '@/components/ui/toast';
import { companiesKey, useCompanies } from '@/hooks/use-companies';
import { useExcelEvents } from '@/hooks/use-excel-events';
import {
  ClientApiError,
  createCompany,
  patchCompany,
  removeCompany,
  type CompaniesResponse,
} from '@/lib/api/client';
import { emptyCompanyInput, recordToInput } from '@/lib/companies/mapper';
import type { CompanyInput, CompanyRecord, UserStatus } from '@/types/company';
import { DeadlinePanel } from './deadline-panel';
import { KpiGrid } from './kpi-grid';
import { StatusCharts } from './status-chart';

type ToastMessage = { message: string; kind: 'success' | 'error' } | null;

export function DashboardShell({
  initialData,
  initialTab = 'overview',
}: {
  initialData: CompaniesResponse;
  initialTab?: AppTab;
}) {
  const queryClient = useQueryClient();
  const companies = useCompanies(initialData);

  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [editorRecord, setEditorRecord] = useState<
    CompanyRecord | null | undefined
  >(undefined);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [draftForRetry, setDraftForRetry] = useState<CompanyInput | null>(null);
  const [toast, setToast] = useState<ToastMessage>(null);

  const selectTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'overview') url.searchParams.delete('tab');
      else url.searchParams.set('tab', tab);
      window.history.replaceState(null, '', url.toString());
    }
  }, []);

  const notify = useCallback(
    (message: string, kind: 'error' | 'success' = 'success') => {
      setToast({ message, kind });
    },
    [],
  );

  useExcelEvents(notify);

  const response = companies.data;
  const records = response.data.records;
  const version = response.meta.version;
  const syncStatus = response.data.syncStatus;
  const sourceFileName = response.data.sourceFileName ?? 'internships.xlsx';
  const lastBackupAt = response.data.lastBackupAt ?? null;

  const updateCache = (next: {
    data: { records: CompanyRecord[]; total: number };
    meta: { version: string; lastModifiedAt: string };
  }) => {
    queryClient.setQueryData<CompaniesResponse>(companiesKey, (prev) => ({
      data: {
        records: next.data.records,
        total: next.data.total,
        syncStatus: 'synced',
        sourceFileName: prev?.data.sourceFileName ?? sourceFileName,
        lastBackupAt: new Date().toISOString(),
      },
      meta: next.meta,
    }));
  };

  const handleError = async (
    error: unknown,
    draft?: CompanyInput,
    targetRecord?: CompanyRecord | null,
  ) => {
    const api = error instanceof ClientApiError ? error : null;
    if (api?.detail.code === 'VERSION_CONFLICT') {
      const effectiveDraft = draft ?? emptyCompanyInput();
      const refreshed = await companies.refetch({ cancelRefetch: false });
      const latestRecords = refreshed.data?.data.records ?? records;
      const latestRecord = targetRecord
        ? (latestRecords.find((r) => r.id === targetRecord.id) ?? null)
        : null;
      setConflict({
        recordId: targetRecord?.id ?? null,
        companyName:
          targetRecord?.companyName ||
          effectiveDraft.companyName ||
          'รายการที่แก้ไข',
        draft: effectiveDraft,
        latestRecord,
      });
      setShowConflictDialog(true);
    }
    if (api?.detail.code === 'WORKBOOK_LOCKED') {
      setLocked(true);
    }
    const message =
      api?.detail.message ??
      (error instanceof Error ? error.message : 'ดำเนินการไม่สำเร็จ');
    setServerError(message);
    notify(message, 'error');
  };

  const openAdd = () => {
    const draft = emptyCompanyInput();
    setEditorRecord(null);
    setDraftForRetry(draft);
    setServerError(null);
  };

  const openEdit = (record: CompanyRecord) => {
    setEditorRecord(record);
    setDraftForRetry(recordToInput(record));
    setServerError(null);
  };

  const submit = async (input: CompanyInput) => {
    setBusy(true);
    setServerError(null);
    try {
      const next = editorRecord
        ? await patchCompany(editorRecord.id, version, input)
        : await createCompany(version, input);
      updateCache(next);
      setEditorRecord(undefined);
      setLocked(false);
      setConflict(null);
      notify('บันทึกลง Excel แล้ว');
    } catch (error) {
      await handleError(error, input, editorRecord);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (confirmationName: string) => {
    if (!editorRecord) return;
    setBusy(true);
    setServerError(null);
    try {
      const next = await removeCompany(
        editorRecord.id,
        version,
        confirmationName,
      );
      updateCache(next);
      setEditorRecord(undefined);
      notify('ลบรายการและบันทึก backup แล้ว');
    } catch (error) {
      await handleError(error, recordToInput(editorRecord), editorRecord);
    } finally {
      setBusy(false);
    }
  };

  const quickStatus = async (record: CompanyRecord, status: UserStatus) => {
    try {
      const next = await patchCompany(record.id, version, {
        userStatus: status,
      });
      updateCache(next);
      const label = status ?? 'ยังไม่สมัคร';
      notify(`อัปเดตสถานะเป็น “${label}” แล้ว`);
    } catch (error) {
      await handleError(
        error,
        { ...recordToInput(record), userStatus: status },
        record,
      );
    }
  };

  const syncNow = async () => {
    const result = await companies.refetch({ cancelRefetch: false });
    if (result.error) {
      await handleError(result.error);
      return;
    }
    if (result.data?.data.syncStatus === 'error') {
      const message =
        result.data.data.errorMessage ?? 'ไม่สามารถอ่านไฟล์ Excel รุ่นล่าสุดได้';
      setServerError(message);
      notify(message, 'error');
      return;
    }
    setLocked(false);
    notify('ตรวจและซิงก์ข้อมูลจาก Excel ล่าสุดแล้ว');
  };

  const retry = () => {
    if (draftForRetry) {
      void submit(draftForRetry);
    } else {
      void syncNow();
    }
  };

  const resolveConflict = async (merged: CompanyInput) => {
    if (!conflict) return;
    setBusy(true);
    setServerError(null);
    try {
      const latestVersion = companies.data.meta.version;
      const next = conflict.recordId
        ? await patchCompany(conflict.recordId, latestVersion, merged)
        : await createCompany(latestVersion, merged);
      updateCache(next);
      setConflict(null);
      setShowConflictDialog(false);
      setEditorRecord(undefined);
      notify('บันทึกค่าที่เลือกและซิงก์ลง Excel แล้ว');
    } catch (error) {
      await handleError(error, merged, conflict.latestRecord);
    } finally {
      setBusy(false);
    }
  };

  const effectiveSyncStatus = companies.isFetching
    ? 'reading'
    : locked
      ? 'locked'
      : syncStatus;
  const lastCheckedAt = new Date(companies.dataUpdatedAt).toISOString();

  return (
    <div className="min-h-screen flex bg-canvas text-text-primary">
      <a href="#main-content" className="skip-link">
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Persistent Desktop Sidebar (240px on >= 1024px) */}
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={selectTab}
        syncStatus={effectiveSyncStatus}
        lastSyncedAt={lastCheckedAt}
        hasConflict={Boolean(conflict)}
        onSync={() => void syncNow()}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0">
        <main
          id="main-content"
          className={`flex-1 w-full px-4 pt-4 pb-6 sm:px-6 lg:p-8 flex flex-col ${
            activeTab === 'companies'
              ? 'gap-3 lg:gap-6 max-w-[1200px]'
              : activeTab === 'settings'
                ? 'gap-3 lg:gap-8 max-w-[1000px]'
                : 'gap-3 lg:gap-8 max-w-[1200px]'
          }`}
        >
          {/* Global Sync Error / File Lock Alert on Overview & Companies */}
          {activeTab !== 'settings' && syncStatus === 'error' && (
            <div
              role="alert"
              className="p-4 rounded-[12px] bg-status-error-bg border border-danger/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start sm:items-center gap-2.5">
                <Icon
                  name="error"
                  size={20}
                  className="text-on-status-error-bg mt-0.5 sm:mt-0"
                />
                <span className="font-label text-label-md text-on-status-error-bg">
                  <strong>ใช้ข้อมูลล่าสุดที่อ่านสำเร็จ</strong>
                  {response.data.errorMessage
                    ? ` · ${response.data.errorMessage}`
                    : ' · Excel รุ่นล่าสุดอ่านไม่สำเร็จ'}
                </span>
              </div>
              <Button
                variant="danger"
                size="sm"
                icon="refresh"
                onClick={() => void syncNow()}
                className="shrink-0"
              >
                ลองอ่านใหม่
              </Button>
            </div>
          )}

          {activeTab !== 'settings' && locked && (
            <FileLockAlert onRetry={retry} busy={busy} />
          )}

          {/* TAB 1: OVERVIEW (ภาพรวม) */}
          {activeTab === 'overview' && (
            <>
              <header className="flex items-center justify-between gap-2 lg:gap-4">
                <div className="flex flex-col lg:gap-1 min-w-0">
                  <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary">
                    <span className="hidden lg:inline">
                      ภาพรวมการสมัครฝึกงาน
                    </span>
                    <span className="lg:hidden">ภาพรวม</span>
                  </h1>
                  <p className="hidden lg:block font-body text-body-md text-text-secondary">
                    สรุปกำหนดส่งที่ใกล้ถึง ความคืบหน้า และบริษัทที่ต้องติดตามต่อ
                  </p>
                  <span className="lg:hidden font-label text-label-md text-text-secondary">
                    Tech Intern Tracker
                  </span>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  icon="add"
                  onClick={openAdd}
                  className="gap-1 lg:gap-2 px-3 lg:px-4 text-label-md lg:text-label-lg shrink-0"
                >
                  เพิ่มบริษัท
                </Button>
              </header>

              <div className="flex flex-col gap-6 lg:gap-8">
                <KpiGrid records={records} />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7">
                    <DeadlinePanel
                      records={records}
                      onOpen={openEdit}
                      onViewAll={() => selectTab('companies')}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <StatusCharts records={records} />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: COMPANIES (บริษัท) */}
          {activeTab === 'companies' && (
            <>
              <header className="flex items-center justify-between gap-2 lg:gap-4">
                <div className="flex flex-col lg:gap-1 min-w-0">
                  <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary">
                    <span className="hidden lg:inline">รายชื่อบริษัท</span>
                    <span className="lg:hidden">บริษัท</span>
                  </h1>
                  <p className="hidden lg:block font-body text-body-md text-text-secondary">
                    ค้นหา กรอง และอัปเดตสถานะการสมัครได้จากตารางโดยตรง
                  </p>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  icon="add"
                  onClick={openAdd}
                  className="gap-1 lg:gap-2 px-3 lg:px-4 text-label-md lg:text-label-lg shrink-0"
                >
                  เพิ่มบริษัท
                </Button>
              </header>

              <CompanyDirectory
                records={records}
                mutationsDisabled={syncStatus === 'error'}
                onOpen={openEdit}
                onQuickStatus={quickStatus}
                onAdd={openAdd}
              />
            </>
          )}

          {/* TAB 3: EXCEL & SETTINGS (การตั้งค่า) */}
          {activeTab === 'settings' && (
            <ExcelSettingsView
              sourceFileName={sourceFileName}
              lastSyncedAt={lastCheckedAt}
              lastBackupAt={lastBackupAt}
              syncStatus={effectiveSyncStatus}
              locked={locked}
              errorMessage={response.data.errorMessage}
              busy={busy}
              syncing={companies.isFetching}
              conflict={conflict}
              onSync={() => void syncNow()}
              onRetryLock={retry}
              onResolveConflict={resolveConflict}
              onDismissConflict={() => setConflict(null)}
            />
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation (< 1024px) */}
      <MobileBottomNav activeTab={activeTab} onSelectTab={selectTab} />

      {/* Company Detail / Edit Drawer (Desktop) & Contextual Screen (Mobile) */}
      {editorRecord !== undefined && (
        <CompanyForm
          record={editorRecord}
          initialValues={
            editorRecord ? recordToInput(editorRecord) : emptyCompanyInput()
          }
          busy={busy}
          locked={locked}
          mutationsDisabled={syncStatus === 'error'}
          serverError={serverError}
          onSubmit={submit}
          onDelete={remove}
          onDraftChange={setDraftForRetry}
          onClose={() => setEditorRecord(undefined)}
        />
      )}

      {/* Conflict Dialog when conflict occurs outside Settings */}
      {showConflictDialog && conflict && (
        <ConflictDialog
          draft={conflict.draft}
          onReload={() => {
            setShowConflictDialog(false);
            setEditorRecord(undefined);
            selectTab('settings');
          }}
          onClose={() => setShowConflictDialog(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          kind={toast.kind}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
