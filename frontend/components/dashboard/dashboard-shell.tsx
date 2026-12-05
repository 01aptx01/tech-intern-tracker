'use client';

import type { ReactNode } from 'react';
import type { CompaniesClient } from '@/frontend/api/companies';
import { CompareView } from '@/frontend/components/companies/compare-view';
import { FollowUpPanel } from './follow-up-panel';
import { MilestonePanel } from './milestone-panel';
import { CompanyDirectory } from '@/frontend/components/companies/company-directory';
import { CompanyForm } from '@/frontend/components/companies/company-form';
import { AppSidebar } from '@/frontend/components/layout/app-sidebar';
import { MobileBottomNav } from '@/frontend/components/layout/mobile-bottom-nav';
import type { AppTab } from '@/frontend/components/layout/navigation-types';
import { ExcelSettingsView } from '@/frontend/components/settings/excel-settings-view';
import { ConflictDialog } from '@/frontend/components/sync/conflict-dialog';
import { FileLockAlert } from '@/frontend/components/sync/file-lock-alert';
import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';
import { Toast } from '@/frontend/components/ui/toast';
import type { CompaniesResponse } from '@/shared/types/api';
import { emptyCompanyInput, recordToInput } from '@/shared/companies/mapper';
import { useDashboard } from './use-dashboard';
import { DeadlinePanel } from './deadline-panel';
import { KpiGrid } from './kpi-grid';
import { StatusCharts } from './status-chart';

export function DashboardShell({
  initialData,
  initialTab = 'overview',
  site,
}: {
  initialData: CompaniesResponse;
  initialTab?: AppTab;
  site?: {
    client: CompaniesClient;
    settings: ReactNode;
    accountControls: ReactNode;
    storage: 'browser' | 'cloud';
  };
}) {
  const {
    activeTab,
    selectTab,
    editorRecord,
    setEditorRecord,
    busy,
    locked,
    serverError,
    conflict,
    setConflict,
    showConflictDialog,
    setShowConflictDialog,
    toast,
    setToast,
    records,
    syncStatus,
    sourceErrorMessage,
    sourceFileName,
    sourceType,
    sourceUrl,
    lastBackupAt,
    effectiveSyncStatus,
    lastCheckedAt,
    companies,
    openAdd,
    openEdit,
    submit,
    autoSave,
    remove,
    quickStatus,
    syncNow,
    retry,
    resolveConflict,
    setDraftForRetry,
  } = useDashboard(initialData, initialTab, site?.client, site?.storage);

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
        browserStorage={site?.storage === 'browser'}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0">
        <main
          id="main-content"
          className={`motion-page flex-1 w-full px-4 pt-4 pb-6 sm:px-6 lg:p-8 flex flex-col ${
            activeTab === 'companies'
              ? 'gap-3 lg:gap-6 max-w-[1200px]'
              : activeTab === 'settings'
                ? 'gap-3 lg:gap-8 max-w-[1000px]'
                : 'gap-3 lg:gap-8 max-w-[1200px]'
          }`}
        >
          {site?.accountControls}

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
                  {sourceErrorMessage
                    ? ` · ${sourceErrorMessage}`
                    : ' · แหล่งข้อมูลรุ่นล่าสุดอ่านไม่สำเร็จ'}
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
                    <span className="hidden lg:inline">ภาพรวมการสมัครฝึกงาน</span>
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
                <FollowUpPanel records={records} onOpen={openEdit} />
                <MilestonePanel records={records} onOpen={openEdit} />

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

          {activeTab === 'compare' && (
            <CompareView records={records} onOpen={openEdit} />
          )}

          {/* TAB 3: EXCEL & SETTINGS (การตั้งค่า) */}
          {activeTab === 'settings' &&
            (site ? (
              site.settings
            ) : (
              <ExcelSettingsView
                sourceFileName={sourceFileName}
                sourceType={sourceType}
                sourceUrl={sourceUrl}
                lastSyncedAt={lastCheckedAt}
                lastBackupAt={lastBackupAt}
                syncStatus={effectiveSyncStatus}
                locked={locked}
                errorMessage={sourceErrorMessage}
                busy={busy}
                syncing={companies.isFetching}
                conflict={conflict}
                onSync={() => void syncNow()}
                onRetryLock={retry}
                onResolveConflict={resolveConflict}
                onDismissConflict={() => setConflict(null)}
              />
            ))}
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
          onAutoSave={site?.storage === 'cloud' ? autoSave : undefined}
          autoSavePaused={Boolean(conflict)}
          onDelete={remove}
          onDraftChange={setDraftForRetry}
          onClose={() => setEditorRecord(undefined)}
        />
      )}

      {/* Conflict Dialog when conflict occurs outside Settings */}
      {showConflictDialog && conflict && (
        <ConflictDialog
          draft={conflict.draft}
          browserStorage={Boolean(site)}
          onReload={() => {
            setShowConflictDialog(false);
            setEditorRecord(undefined);
            if (site) setConflict(null);
            selectTab(site ? 'companies' : 'settings');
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
