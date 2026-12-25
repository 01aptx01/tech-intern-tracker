'use client';

import type { CompaniesResponse } from '@/shared/types/api';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { CompanyFilters } from '@/frontend/companies/filter-types';
import type { AppTab } from '@/frontend/components/layout/navigation-types';
import type { ConflictState } from '@/frontend/components/settings/excel-settings-view';
import { companiesKey, useCompanies } from '@/frontend/hooks/use-companies';
import { useExcelEvents } from '@/frontend/hooks/use-excel-events';
import {
  ClientApiError,
  httpCompanies,
  type CompaniesClient,
} from '@/frontend/api/companies';
import { emptyCompanyInput, recordToInput } from '@/shared/companies/mapper';
import type {
  CompanyInput,
  CompanyRecord,
  UserStatus,
} from '@/shared/types/company';

type ToastMessage = { message: string; kind: 'success' | 'error' } | null;

export const INITIAL_COMPANY_FILTERS: CompanyFilters = {
  query: '',
  announcementStatuses: [],
  userStatuses: [],
  techRoles: [],
  programTypes: [],
  evidenceLevels: [],
  locations: [],
  workModes: [],
  deadline: 'all',
};

export function useDashboard(
  initialData: CompaniesResponse,
  initialTab: AppTab,
  siteClient?: CompaniesClient,
  siteStorage?: 'browser' | 'cloud',
) {
  const queryClient = useQueryClient();
  const { fetchCompanies, createCompany, patchCompany, removeCompany } =
    siteClient ?? httpCompanies;
  const cloudSync = siteStorage === 'cloud';
  const companies = useCompanies(initialData, fetchCompanies, cloudSync);

  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [detailRecordId, setDetailRecordId] = useState<string | null>(null);
  const [deleteTargetRecordId, setDeleteTargetRecordId] = useState<
    string | null
  >(null);
  const [rawCompareIds, setRawCompareIds] = useState<string[]>([]);
  const [companyFilters, setCompanyFilters] = useState<CompanyFilters>(
    INITIAL_COMPANY_FILTERS,
  );
  const [editorRecord, setEditorRecord] = useState<
    CompanyRecord | null | undefined
  >(undefined);
  const editorBaseVersion = useRef('');
  const editorSaving = useRef(false);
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

  const response = companies.data;
  const records = response.data.records;
  const compareIds = useMemo(() => {
    const valid = new Set(records.map((r) => r.id));
    return rawCompareIds.filter((id) => valid.has(id));
  }, [rawCompareIds, records]);
  const detailRecord = useMemo(
    () =>
      detailRecordId
        ? (records.find((r) => r.id === detailRecordId) ?? null)
        : null,
    [detailRecordId, records],
  );
  const deleteTargetRecord = useMemo(
    () =>
      deleteTargetRecordId
        ? (records.find((r) => r.id === deleteTargetRecordId) ?? null)
        : null,
    [deleteTargetRecordId, records],
  );

  const toggleCompare = useCallback(
    (id: string) => {
      setRawCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((item) => item !== id);
        if (prev.length >= 4) {
          notify('เลือกเปรียบเทียบได้สูงสุด 4 บริษัทพร้อมกัน', 'error');
          return prev;
        }
        return [...prev, id];
      });
    },
    [notify],
  );
  const clearCompare = useCallback(() => setRawCompareIds([]), []);
  const setCompareIds = useCallback(
    (ids: string[]) => setRawCompareIds(ids),
    [],
  );

  const resetCompanyFilters = useCallback(() => {
    setCompanyFilters(INITIAL_COMPANY_FILTERS);
  }, []);

  const navigateToCompaniesWithFilter = useCallback(
    (patch: Partial<CompanyFilters>) => {
      setCompanyFilters({ ...INITIAL_COMPANY_FILTERS, ...patch });
      selectTab('companies');
    },
    [selectTab],
  );
  const version = response.meta.version;
  const syncStatus = companies.isError ? 'error' : response.data.syncStatus;
  const sourceErrorMessage =
    response.data.errorMessage ??
    (companies.error instanceof Error ? companies.error.message : undefined);
  const sourceFileName = response.data.sourceFileName ?? 'internships.xlsx';
  const sourceType = response.data.sourceType ?? 'excel';
  const sourceUrl = response.data.sourceUrl;
  useExcelEvents(notify, siteClient ? null : sourceType);
  const lastBackupAt = response.data.lastBackupAt ?? null;

  const updateCache = async (next: {
    data: { records: CompanyRecord[]; total: number };
    meta: { version: string; lastModifiedAt: string };
  }) => {
    if (cloudSync) await queryClient.cancelQueries({ queryKey: companiesKey });
    queryClient.setQueryData<CompaniesResponse>(companiesKey, (prev) => ({
      data: {
        records: next.data.records,
        total: next.data.total,
        syncStatus: 'synced',
        sourceFileName: prev?.data.sourceFileName ?? sourceFileName,
        sourceType: prev?.data.sourceType ?? sourceType,
        sourceUrl: prev?.data.sourceUrl ?? sourceUrl,
        lastBackupAt:
          !siteClient && sourceType === 'excel'
            ? new Date().toISOString()
            : null,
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
      const refreshed = await companies.refetch({ cancelRefetch: cloudSync });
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

  const openDetail = (record: CompanyRecord) => {
    setDetailRecordId(record.id);
    setServerError(null);
  };

  const closeDetail = () => {
    setDetailRecordId(null);
  };

  const openAdd = () => {
    const draft = emptyCompanyInput();
    editorBaseVersion.current = version;
    setDetailRecordId(null);
    setEditorRecord(null);
    setDraftForRetry(draft);
    setServerError(null);
  };

  const openEdit = (record: CompanyRecord) => {
    editorBaseVersion.current = version;
    setDetailRecordId(null);
    setEditorRecord(record);
    setDraftForRetry(recordToInput(record));
    setServerError(null);
  };

  const openDeleteFromDetail = (record: CompanyRecord) => {
    editorBaseVersion.current = version;
    setDetailRecordId(null);
    setDeleteTargetRecordId(record.id);
    setServerError(null);
  };

  const closeDeleteDialog = () => {
    setDeleteTargetRecordId(null);
  };

  const saveEditor = async (input: CompanyInput, keepOpen: boolean) => {
    if (editorSaving.current) return false;
    editorSaving.current = true;
    setBusy(true);
    setServerError(null);
    try {
      const baseVersion = siteClient ? editorBaseVersion.current : version;
      const next = editorRecord
        ? await patchCompany(editorRecord.id, baseVersion, input)
        : await createCompany(baseVersion, input);
      await updateCache(next);
      editorBaseVersion.current = next.meta.version;
      setEditorRecord(keepOpen ? next.data.record : undefined);
      setLocked(false);
      setConflict(null);
      if (keepOpen) return true;
      notify(
        cloudSync
          ? 'บันทึกและซิงก์ข้อมูลแล้ว'
          : siteClient
            ? 'บันทึกข้อมูลในเบราว์เซอร์แล้ว'
            : sourceType === 'google'
              ? 'บันทึกลง Google Sheets แล้ว'
              : 'บันทึกลง Excel แล้ว',
      );
      return true;
    } catch (error) {
      await handleError(error, input, editorRecord);
      return false;
    } finally {
      editorSaving.current = false;
      setBusy(false);
    }
  };

  const submit = async (input: CompanyInput) => {
    await saveEditor(input, false);
  };
  const autoSave = (input: CompanyInput) => saveEditor(input, true);

  const deleteByRecord = async (
    target: CompanyRecord,
    confirmationName: string,
  ) => {
    if (editorSaving.current) return;
    editorSaving.current = true;
    setBusy(true);
    setServerError(null);
    try {
      const next = await removeCompany(
        target.id,
        siteClient ? editorBaseVersion.current : version,
        confirmationName,
      );
      await updateCache(next);
      setEditorRecord(undefined);
      setDeleteTargetRecordId(null);
      setDetailRecordId(null);
      notify(
        siteClient
          ? 'ลบรายการแล้ว'
          : sourceType === 'google'
            ? 'ลบรายการจาก Google Sheets แล้ว'
            : 'ลบรายการและบันทึก backup แล้ว',
      );
    } catch (error) {
      await handleError(error, recordToInput(target), target);
    } finally {
      editorSaving.current = false;
      setBusy(false);
    }
  };

  const remove = async (confirmationName: string) => {
    if (!editorRecord) return;
    await deleteByRecord(editorRecord, confirmationName);
  };

  const confirmDeleteFromDialog = async (confirmationName: string) => {
    if (!deleteTargetRecord) return;
    await deleteByRecord(deleteTargetRecord, confirmationName);
  };

  const quickStatus = async (record: CompanyRecord, status: UserStatus) => {
    try {
      const next = await patchCompany(record.id, version, {
        userStatus: status,
      });
      await updateCache(next);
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
        result.data.data.errorMessage ?? 'ไม่สามารถอ่านแหล่งข้อมูลล่าสุดได้';
      setServerError(message);
      notify(message, 'error');
      return;
    }
    setLocked(false);
    notify(
      cloudSync
        ? 'ซิงก์ข้อมูลล่าสุดแล้ว'
        : siteClient
          ? 'อ่านข้อมูลล่าสุดจากเบราว์เซอร์แล้ว'
          : sourceType === 'google'
            ? 'ซิงก์ข้อมูลจาก Google Sheets ล่าสุดแล้ว'
            : 'ตรวจและซิงก์ข้อมูลจาก Excel ล่าสุดแล้ว',
    );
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
      await updateCache(next);
      setConflict(null);
      setShowConflictDialog(false);
      setEditorRecord(undefined);
      notify(
        siteClient
          ? 'บันทึกค่าที่เลือกแล้ว'
          : sourceType === 'google'
            ? 'บันทึกค่าที่เลือกลง Google Sheets แล้ว'
            : 'บันทึกค่าที่เลือกและซิงก์ลง Excel แล้ว',
      );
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

  return {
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
    resetCompanyFilters,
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
  };
}
