'use client';

import type { ReactNode } from 'react';
import type { CompaniesClient } from '@/frontend/api/companies';
import { CompanyDetailModal } from '@/frontend/components/companies/company-detail-modal';
import { CompanyDirectory } from '@/frontend/components/companies/company-directory';
import { CompanyForm } from '@/frontend/components/companies/company-form';
import { CompareView } from '@/frontend/components/companies/compare-view';
import { DeleteConfirmModal } from '@/frontend/components/companies/delete-confirm-modal';
import { AppSidebar } from '@/frontend/components/layout/app-sidebar';
import { MobileBottomNav } from '@/frontend/components/layout/mobile-bottom-nav';
import type { AppTab } from '@/frontend/components/layout/navigation-types';
import { ExcelSettingsView } from '@/frontend/components/settings/excel-settings-view';
import { ConflictDialog } from '@/frontend/components/sync/conflict-dialog';
import { FileLockAlert } from '@/frontend/components/sync/file-lock-alert';
import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';
import { Toast } from '@/frontend/components/ui/toast';
import { emptyCompanyInput, recordToInput } from '@/shared/companies/mapper';
import type { CompaniesResponse } from '@/shared/types/api';
import { ActionCenterPanel } from './action-center-panel';
import { KpiGrid } from './kpi-grid';
import { StatusCharts } from './status-chart';
import { useDashboard } from './use-dashboard';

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
    detailRecord,
    openDetail,
    closeDetail,
    deleteTargetRecord,
    openDeleteFromDetail,
    closeDeleteDialog,
    confirmDeleteFromDialog,
    compareIds,
    toggleCompare,
    clearCompare,
    setCompareIds,
    companyFilters,
    setCompanyFilters,
    navigateToCompaniesWithFilter,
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

      {/* Persistent Desktop Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={selectTab}
        syncStatus={effectiveSyncStatus}
        lastSyncedAt={lastCheckedAt}
        hasConflict={Boolean(conflict)}
        onSync={() => void syncNow()}
        browserStorage={site?.storage === 'browser'}
        compareCount={compareIds.length}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0">
        <main
          id="main-content"
          className={`motion-page flex-1 w-full px-4 pt-4 pb-6 sm:px-6 lg:p-8 flex flex-col ${
            activeTab === 'settings'
              ? 'gap-4 lg:gap-7 max-w-[1040px]'
              : 'gap-4 lg:gap-6 max-w-[1280px]'
          }`}
        >
          {site?.accountControls}

          {/* Global Sync Error / File Lock Alert */}
          {activeTab !== 'settings' && syncStatus === 'error' && (
            <div
              role="alert"
              className="p-4 rounded-[14px] bg-status-error-bg border border-danger/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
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

          {/* TAB 1: OVERVIEW v2 (R0 / R0B) */}
          {activeTab === 'overview' && (
            <>
              <header className="flex items-center justify-between gap-3 lg:gap-4">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-text-primary">
                    <span className="hidden lg:inline">ภาพรวมการสมัครฝึกงาน</span>
                    <span className="lg:hidden">ภาพรวม</span>
                  </h1>
                  <p className="hidden lg:block font-body text-body-md text-text-secondary">
                    คลิกที่การ์ดตัวเลขหรือกราฟเพื่อกรองดูรายชื่อบริษัทในกลุ่มนั้นได้ทันที
                  </p>
                  <span className="lg:hidden font-label text-label-md text-text-secondary">
                    Intern Tracker
                  </span>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  icon="add"
                  onClick={openAdd}
                  className="gap-1.5 px-4 lg:px-5 shrink-0"
                >
                  เพิ่มบริษัทใหม่
                </Button>
              </header>

              <div className="flex flex-col gap-5 lg:gap-6">
                <KpiGrid
                  records={records}
                  onFilterAll={() => navigateToCompaniesWithFilter({})}
                  onFilterApplied={() =>
                    navigateToCompaniesWithFilter({
                      userStatuses: [
                        'สมัครแล้ว รอการติดต่อ',
                        'กำลังดำเนินการ',
                        'รับแล้ว',
                        'ไม่รับ',
                      ],
                    })
                  }
                  onFilterDeadline30={() =>
                    navigateToCompaniesWithFilter({
                      announcementStatuses: ['เปิดรับ', 'Rolling'],
                      deadline: '30',
                    })
                  }
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-8">
                    <ActionCenterPanel records={records} onOpen={openDetail} />
                  </div>
                  <div className="lg:col-span-4">
                    <StatusCharts
                      records={records}
                      onSelectAnnouncementStatus={(status) =>
                        navigateToCompaniesWithFilter({
                          announcementStatuses: [status],
                        })
                      }
                      onSelectRole={(role) =>
                        navigateToCompaniesWithFilter({ techRoles: [role] })
                      }
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: COMPANIES v2 (R1 / R2 / R4 / R5) */}
          {activeTab === 'companies' && (
            <>
              <div className="flex lg:hidden items-center justify-between gap-2">
                <h1 className="font-headline text-headline-lg-mobile text-text-primary">
                  บริษัท
                </h1>
                <Button
                  variant="primary"
                  size="sm"
                  icon="add"
                  onClick={openAdd}
                  className="shrink-0"
                >
                  เพิ่มบริษัท
                </Button>
              </div>

              <CompanyDirectory
                records={records}
                mutationsDisabled={syncStatus === 'error'}
                onOpen={openDetail}
                onQuickStatus={quickStatus}
                onAdd={openAdd}
                filters={companyFilters}
                onFiltersChange={setCompanyFilters}
                compareIds={compareIds}
                onToggleCompare={toggleCompare}
                onClearCompare={clearCompare}
                onGoToCompare={() => selectTab('compare')}
              />
            </>
          )}

          {/* TAB 3: COMPARE v2 (R3 / R3B) */}
          {activeTab === 'compare' && (
            <CompareView
              records={records}
              onOpen={openDetail}
              selectedIds={compareIds}
              onChangeSelectedIds={setCompareIds}
            />
          )}

          {/* TAB 4: SETTINGS v2 (R6 / R6B) */}
          {activeTab === 'settings' &&
            (site ? (
              site.settings
            ) : (
              <ExcelSettingsView
                sourceFileName={sourceFileName}
                sourceType={sourceType}
                sourceUrl={sourceUrl}
                recordCount={records.length}
                records={records}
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
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={selectTab}
        compareCount={compareIds.length}
      />

      {/* Read-Only Company Detail Modal */}
      {detailRecord && (
        <CompanyDetailModal
          record={detailRecord}
          compared={compareIds.includes(detailRecord.id)}
          mutationsDisabled={syncStatus === 'error'}
          onToggleCompare={toggleCompare}
          onEdit={openEdit}
          onDelete={openDeleteFromDetail}
          onClose={closeDetail}
        />
      )}

      {/* Company Add / Edit Modal */}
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

      {/* Standalone Delete Confirmation Modal (when deleting from Detail View) */}
      {deleteTargetRecord && (
        <DeleteConfirmModal
          companyName={deleteTargetRecord.companyName}
          busy={busy}
          mutationsDisabled={syncStatus === 'error'}
          onConfirm={confirmDeleteFromDialog}
          onClose={closeDeleteDialog}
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
