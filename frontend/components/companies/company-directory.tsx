'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/frontend/components/ui/button';
import { CompanyAvatar } from '@/frontend/components/ui/company-avatar';
import { EmptyState } from '@/frontend/components/ui/empty-state';
import { Icon } from '@/frontend/components/ui/icon';
import { useDebouncedValue } from '@/frontend/hooks/use-debounced-value';
import { filterCompanies, sortCompanies } from '@/frontend/companies/filters';
import {
  formatDeadlineCountdown,
  formatThaiShortDate,
} from '@/frontend/companies/format';
import type { CompanyRecord, UserStatus } from '@/shared/types/company';
import type { CompanyFilters, SortKey } from '@/frontend/companies/filter-types';
import { CompanyKanban } from './company-kanban';
import { CompareDock } from './compare-dock';
import {
  CompanyToolbar,
  DEFAULT_COLUMNS,
  type ColumnVisibility,
  type CompanyViewMode,
} from './company-toolbar';
import {
  MobileFilterSheet,
  type MobileCardExtraFields,
} from './mobile-filter-sheet';
import { InlineStatusDropdown, StatusBadge } from './status-badge';

const initialFilters: CompanyFilters = {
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

function getPrimaryPosition(record: CompanyRecord): string {
  if (record.openPrograms.length > 0) return record.openPrograms[0];
  if (record.interestedPositions) return record.interestedPositions;
  if (record.techRoles.length > 0) return record.techRoles.slice(0, 2).join(' / ');
  if (record.business) return record.business;
  return '—';
}

function getPrimaryTrack(record: CompanyRecord): string {
  if (record.techRoles.length === 0) return '—';
  if (record.techRoles.length <= 2) return record.techRoles.join(' / ');
  return `${record.techRoles.slice(0, 2).join(' / ')} +${record.techRoles.length - 2}`;
}

function formatAllowance(record: CompanyRecord): string {
  if (record.allowanceAmount !== null && record.allowanceAmount !== '') {
    const amount = Number(record.allowanceAmount).toLocaleString('th-TH');
    return `${amount} ฿${record.allowanceUnit ? `/${record.allowanceUnit}` : ''}`;
  }
  return record.allowance || 'ไม่ระบุ';
}

function formatLocationMode(record: CompanyRecord): string {
  const parts = [record.workMode, record.thailandLocation].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : 'ไม่ระบุ';
}

export interface CompanyDirectoryProps {
  records: CompanyRecord[];
  mutationsDisabled?: boolean;
  onOpen: (record: CompanyRecord) => void;
  onQuickStatus: (record: CompanyRecord, status: UserStatus) => Promise<void>;
  onAdd?: () => void;
  filters?: CompanyFilters;
  onFiltersChange?: (next: CompanyFilters) => void;
  compareIds?: string[];
  onToggleCompare?: (id: string) => void;
  onClearCompare?: () => void;
  onGoToCompare?: () => void;
}

export function CompanyDirectory({
  records,
  mutationsDisabled = false,
  onOpen,
  onQuickStatus,
  onAdd,
  filters: controlledFilters,
  onFiltersChange,
  compareIds = [],
  onToggleCompare,
  onClearCompare,
  onGoToCompare,
}: CompanyDirectoryProps) {
  const [internalFilters, setInternalFilters] =
    useState<CompanyFilters>(initialFilters);
  const filters = controlledFilters ?? internalFilters;
  const setFilters = onFiltersChange ?? setInternalFilters;

  const [query, setQuery] = useState(filters.query);
  const debounced = useDebouncedValue(query);
  const [viewMode, setViewMode] = useState<CompanyViewMode>('cards');
  const [minAllowanceChip, setMinAllowanceChip] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('applicationDeadline');
  const [columns, setColumns] = useState<ColumnVisibility>(DEFAULT_COLUMNS);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [extraFields, setExtraFields] = useState<MobileCardExtraFields>({
    followUpAt: false,
    contactedAt: false,
  });
  const [page, setPage] = useState(1);
  const pageSize = 24;

  const effective = useMemo(
    () => ({ ...filters, query: debounced }),
    [debounced, filters],
  );

  const filtered = useMemo(() => {
    const base = sortCompanies(
      filterCompanies(records, effective),
      sortKey,
      'asc',
    );
    if (!minAllowanceChip) return base;
    return base.filter((record) => {
      if (record.allowanceAmount === null || record.allowanceAmount === '')
        return false;
      const amount = Number(record.allowanceAmount);
      if (record.allowanceUnit === 'เดือน') return amount >= 16000;
      if (record.allowanceUnit === 'วัน') return amount >= 800;
      return amount >= 800;
    });
  }, [records, effective, sortKey, minAllowanceChip]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages);
  const visible = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const options = useMemo(
    () => ({
      techRoles: [
        ...new Set(records.flatMap((record) => record.techRoles)),
      ].sort(),
      programTypes: [
        ...new Set(records.flatMap((record) => record.programTypes)),
      ].sort(),
      locations: [
        ...new Set(
          records
            .map((record) => record.thailandLocation)
            .filter((value): value is string => Boolean(value)),
        ),
      ].sort(),
      workModes: [
        ...new Set(
          records
            .map((record) => record.workMode)
            .filter((value): value is string => Boolean(value)),
        ),
      ].sort(),
    }),
    [records],
  );

  const quick = async (record: CompanyRecord, status: UserStatus) => {
    setSavingId(record.id);
    try {
      await onQuickStatus(record, status);
    } finally {
      setSavingId(null);
    }
  };

  const resetAll = () => {
    setQuery('');
    setFilters(initialFilters);
    setMinAllowanceChip(false);
    setPage(1);
  };

  const hasActiveSearchOrFilter =
    Boolean(debounced.trim()) ||
    filters.announcementStatuses.length > 0 ||
    filters.userStatuses.length > 0 ||
    filters.techRoles.length > 0 ||
    filters.programTypes.length > 0 ||
    filters.evidenceLevels.length > 0 ||
    filters.locations.length > 0 ||
    filters.workModes.length > 0 ||
    filters.deadline !== 'all' ||
    minAllowanceChip;

  return (
    <div id="company-directory" className="flex flex-col gap-4 lg:gap-5">
      <CompanyToolbar
        query={query}
        onQuery={(value) => {
          setQuery(value);
          setPage(1);
        }}
        filters={filters}
        onFilters={(value) => {
          setFilters(value);
          setPage(1);
        }}
        options={options}
        resultCount={filtered.length}
        total={records.length}
        records={records}
        sortKey={sortKey}
        onSortKey={(value) => {
          setSortKey(value);
          setPage(1);
        }}
        columns={columns}
        onColumnsChange={setColumns}
        onOpenMobileFilters={() => setMobileFiltersOpen(true)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onAdd={onAdd}
        minAllowanceChip={minAllowanceChip}
        onToggleMinAllowanceChip={() => {
          setMinAllowanceChip((prev) => !prev);
          setPage(1);
        }}
      />

      <output className="sr-only" aria-live="polite" aria-atomic="true">
        ผลลัพธ์ {filtered.length} จาก {records.length} บริษัท
      </output>

      {filtered.length === 0 ? (
        records.length === 0 ? (
          <EmptyState
            icon="inbox"
            title="ยังไม่มีรายการบริษัท"
            description="กด “เพิ่มบริษัท” เพื่อเริ่มติดตามการสมัคร"
            action={
              onAdd && (
                <Button variant="primary" size="md" icon="add" onClick={onAdd}>
                  เพิ่มบริษัท
                </Button>
              )
            }
          />
        ) : (
          <EmptyState
            icon="search_off"
            title="ไม่พบบริษัทที่ตรงกับตัวกรอง"
            description="ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองที่เลือกไว้"
            action={
              hasActiveSearchOrFilter && (
                <Button variant="secondary" size="sm" onClick={resetAll}>
                  ล้างคำค้นหาและตัวกรอง
                </Button>
              )
            }
          />
        )
      ) : viewMode === 'board' ? (
        <CompanyKanban
          records={filtered}
          compareIds={compareIds}
          mutationsDisabled={mutationsDisabled}
          onOpen={onOpen}
          onQuickStatus={quick}
          onToggleCompare={onToggleCompare}
        />
      ) : viewMode === 'table' ? (
        /* Table View v2 (R5 / R5B) */
        <>
          <div className="hidden lg:block w-full overflow-x-auto rounded-[16px] bg-surface border border-border">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/50">
                  {onToggleCompare && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary w-14 text-center"
                    >
                      เทียบ
                    </th>
                  )}
                  <th
                    scope="col"
                    className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                  >
                    บริษัท
                  </th>
                  {columns.position && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      ตำแหน่ง / สายงาน
                    </th>
                  )}
                  <th
                    scope="col"
                    className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                  >
                    เบี้ยเลี้ยง
                  </th>
                  {columns.announcementStatus && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      สถานะประกาศ
                    </th>
                  )}
                  {columns.userStatus && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      สถานะสมัคร
                    </th>
                  )}
                  {columns.deadline && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      กำหนดส่ง
                    </th>
                  )}
                  {columns.contactedAt && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      วันที่ติดต่อ
                    </th>
                  )}
                  {columns.followUpAt && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      วันที่ติดตาม
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((record) => {
                  const countdown = formatDeadlineCountdown(
                    record.applicationDeadline,
                  );
                  const compared = compareIds.includes(record.id);
                  const deadlineColor =
                    countdown?.tone === 'error'
                      ? 'text-on-status-error-bg'
                      : countdown?.tone === 'warning'
                        ? 'text-on-status-warning-bg'
                        : 'text-text-secondary';

                  return (
                    <tr
                      key={record.id}
                      className={`transition-colors duration-state-change ${
                        compared
                          ? 'bg-surface-subtle/35 hover:bg-surface-subtle/55'
                          : 'hover:bg-surface-subtle/40'
                      }`}
                    >
                      {onToggleCompare && (
                        <td className="py-3 px-4 text-center align-middle">
                          <input
                            type="checkbox"
                            checked={compared}
                            onChange={() => onToggleCompare(record.id)}
                            aria-label={`เลือก ${record.companyName} เพื่อเปรียบเทียบ`}
                            className="stitch-checkbox"
                          />
                        </td>
                      )}
                      <td className="py-3 px-4 min-w-[200px] align-middle font-body text-body-md font-semibold text-text-primary">
                        <button
                          type="button"
                          onClick={() => onOpen(record)}
                          className="inline-flex items-center gap-2.5 text-left hover:text-accent transition-colors duration-state-change cursor-pointer"
                        >
                          <CompanyAvatar name={record.companyName} size="sm" />
                          <span>
                            <Highlight
                              text={record.companyName}
                              query={debounced}
                            />
                          </span>
                        </button>
                      </td>
                      {columns.position && (
                        <td className="py-3 px-4 font-body text-body-md text-text-secondary max-w-[240px]">
                          <button
                            type="button"
                            onClick={() => onOpen(record)}
                            className="w-full text-left truncate cursor-pointer hover:text-text-primary transition-colors duration-state-change"
                          >
                            <Highlight
                              text={getPrimaryPosition(record)}
                              query={debounced}
                            />
                          </button>
                          {columns.roles && getPrimaryTrack(record) !== '—' && (
                            <p className="font-label text-label-sm text-text-secondary/80 truncate">
                              {getPrimaryTrack(record)}
                            </p>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-4 font-label text-label-md tabular-nums whitespace-nowrap text-accent">
                        {formatAllowance(record)}
                      </td>
                      {columns.announcementStatus && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusBadge status={record.announcementStatus} />
                        </td>
                      )}
                      {columns.userStatus && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          <InlineStatusDropdown
                            companyName={record.companyName}
                            value={record.userStatus}
                            disabled={mutationsDisabled}
                            saving={savingId === record.id}
                            size="table"
                            onChange={(next) => void quick(record, next)}
                          />
                        </td>
                      )}
                      {columns.deadline && (
                        <td
                          className={`py-3 px-4 font-label text-label-md tabular-nums whitespace-nowrap ${deadlineColor}`}
                        >
                          {record.applicationDeadline
                            ? `${formatThaiShortDate(record.applicationDeadline)}${countdown && countdown.days >= 0 && countdown.days <= 30 ? ` (${countdown.days} วัน)` : ''}`
                            : '—'}
                        </td>
                      )}
                      {columns.contactedAt && (
                        <td className="py-3 px-4 font-label text-label-md text-text-secondary tabular-nums whitespace-nowrap">
                          {formatThaiShortDate(record.contactedAt)}
                        </td>
                      )}
                      {columns.followUpAt && (
                        <td
                          className={`py-3 px-4 font-label text-label-md tabular-nums whitespace-nowrap ${
                            record.followUpAt
                              ? 'text-text-primary'
                              : 'text-text-secondary'
                          }`}
                        >
                          {formatThaiShortDate(record.followUpAt)}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile fallback uses clean cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-3">
            {visible.map((record) => (
              <CompanySpotlightCard
                key={record.id}
                record={record}
                debounced={debounced}
                compared={compareIds.includes(record.id)}
                mutationsDisabled={mutationsDisabled}
                saving={savingId === record.id}
                extraFields={extraFields}
                onOpen={onOpen}
                onQuick={quick}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </>
      ) : (
        /* Spotlight Card Grid View (R1 / R4 — default) */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((record) => (
            <CompanySpotlightCard
              key={record.id}
              record={record}
              debounced={debounced}
              compared={compareIds.includes(record.id)}
              mutationsDisabled={mutationsDisabled}
              saving={savingId === record.id}
              extraFields={extraFields}
              onOpen={onOpen}
              onQuick={quick}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}

      {/* Pagination when > 1 page */}
      {viewMode !== 'board' && pages > 1 && (
        <footer className="flex items-center justify-between gap-3 pt-1">
          <p className="font-label text-label-md text-text-secondary tabular-nums">
            แสดง {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filtered.length)} จาก{' '}
            {filtered.length} บริษัท
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              aria-label="หน้าก่อนหน้า"
              className="inline-flex items-center justify-center w-11 h-11 rounded-[10px] border border-border bg-surface text-text-primary hover:bg-surface-subtle disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Icon name="chevron_left" size={20} />
            </button>
            <span className="font-label text-label-md text-text-secondary tabular-nums px-2">
              {safePage} / {pages}
            </span>
            <button
              type="button"
              disabled={safePage === pages}
              onClick={() => setPage((value) => Math.min(pages, value + 1))}
              aria-label="หน้าถัดไป"
              className="inline-flex items-center justify-center w-11 h-11 rounded-[10px] border border-border bg-surface text-text-primary hover:bg-surface-subtle disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Icon name="chevron_right" size={20} />
            </button>
          </div>
        </footer>
      )}

      {/* Floating Compare Dock */}
      {onToggleCompare && onClearCompare && onGoToCompare && (
        <CompareDock
          records={records}
          selectedIds={compareIds}
          onRemove={onToggleCompare}
          onClear={onClearCompare}
          onCompare={onGoToCompare}
        />
      )}

      <MobileFilterSheet
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        filters={filters}
        onFilters={(next) => {
          setFilters(next);
          setPage(1);
        }}
        sortKey={sortKey}
        onSortKey={(next) => {
          setSortKey(next);
          setPage(1);
        }}
        roleOptions={options.techRoles}
        extraFields={extraFields}
        onExtraFields={setExtraFields}
        resultCount={filtered.length}
        onClearAll={resetAll}
      />
    </div>
  );
}

function CompanySpotlightCard({
  record,
  debounced,
  compared,
  mutationsDisabled,
  saving,
  extraFields,
  onOpen,
  onQuick,
  onToggleCompare,
}: {
  record: CompanyRecord;
  debounced: string;
  compared: boolean;
  mutationsDisabled: boolean;
  saving: boolean;
  extraFields: MobileCardExtraFields;
  onOpen: (record: CompanyRecord) => void;
  onQuick: (record: CompanyRecord, status: UserStatus) => Promise<void>;
  onToggleCompare?: (id: string) => void;
}) {
  const countdown = formatDeadlineCountdown(record.applicationDeadline);
  const showDeadlineTile = Boolean(record.applicationDeadline);
  const allowanceText = formatAllowance(record);
  const hasAllowance =
    (record.allowanceAmount !== null && record.allowanceAmount !== '') ||
    Boolean(record.allowance);

  const deadlineValueColor =
    countdown?.tone === 'error'
      ? 'text-on-status-error-bg'
      : countdown?.tone === 'warning'
        ? 'text-on-status-warning-bg'
        : 'text-text-primary';

  return (
    <article
      className={`rounded-[16px] bg-surface border p-4 lg:p-5 flex flex-col gap-3.5 transition-colors duration-state-change ${
        compared
          ? 'border-accent ring-1 ring-accent/40'
          : 'border-border hover:border-accent/60'
      }`}
    >
      {/* Header: Avatar + Company/Position + Announcement Badge */}
      <button
        type="button"
        onClick={() => onOpen(record)}
        className="flex items-start justify-between gap-2.5 text-left cursor-pointer w-full min-w-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <CompanyAvatar name={record.companyName} size="md" />
          <div className="flex flex-col min-w-0">
            <h2 className="font-title text-[16px] leading-[22px] font-semibold text-text-primary truncate">
              <Highlight text={record.companyName} query={debounced} />
            </h2>
            <p className="font-label text-label-sm text-text-secondary truncate">
              <Highlight text={getPrimaryPosition(record)} query={debounced} />
            </p>
          </div>
        </div>
        <StatusBadge status={record.announcementStatus} />
      </button>

      {/* Recessed 2-Tile Info Block */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[10px] bg-canvas/70 border border-border/60 px-3 py-2.5 flex flex-col gap-0.5 min-w-0">
          <span className="font-label text-[11px] leading-[14px] text-text-secondary">
            เบี้ยเลี้ยง
          </span>
          <span
            className={`font-label text-label-md font-semibold tabular-nums truncate ${
              hasAllowance ? 'text-accent' : 'text-text-secondary'
            }`}
            title={allowanceText}
          >
            {allowanceText}
          </span>
        </div>

        <div className="rounded-[10px] bg-canvas/70 border border-border/60 px-3 py-2.5 flex flex-col gap-0.5 min-w-0">
          <span className="font-label text-[11px] leading-[14px] text-text-secondary">
            {showDeadlineTile ? 'กำหนดส่ง' : 'รูปแบบ & ที่ตั้ง'}
          </span>
          {showDeadlineTile ? (
            <span
              className={`font-label text-label-md font-medium tabular-nums truncate ${deadlineValueColor}`}
            >
              {formatThaiShortDate(record.applicationDeadline)}
              {countdown && countdown.days >= 0 && countdown.days <= 30
                ? ` · อีก ${countdown.days} วัน`
                : ''}
            </span>
          ) : (
            <span className="font-label text-label-md font-medium text-text-primary truncate">
              {formatLocationMode(record)}
            </span>
          )}
        </div>
      </div>

      {(extraFields.followUpAt || extraFields.contactedAt) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-label text-label-sm text-text-secondary tabular-nums">
          {extraFields.followUpAt && (
            <span>ติดตาม: {formatThaiShortDate(record.followUpAt)}</span>
          )}
          {extraFields.contactedAt && (
            <span>ติดต่อ: {formatThaiShortDate(record.contactedAt)}</span>
          )}
        </div>
      )}

      {/* Footer: Inline Status Dropdown + Compare Toggle Button */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
        <InlineStatusDropdown
          companyName={record.companyName}
          value={record.userStatus}
          disabled={mutationsDisabled}
          saving={saving}
          size="table"
          onChange={(next) => void onQuick(record, next)}
        />

        {onToggleCompare && (
          <button
            type="button"
            aria-pressed={compared}
            onClick={() => onToggleCompare(record.id)}
            className={`inline-flex items-center gap-1 min-h-8 px-3 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-state-change border ${
              compared
                ? 'bg-accent text-on-accent border-accent'
                : 'bg-transparent border-border text-text-secondary hover:border-accent/60 hover:text-text-primary'
            }`}
          >
            <span>{compared ? '✓ เลือกเทียบ' : '+ เทียบ'}</span>
          </button>
        )}
      </div>
    </article>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!tokens.length) return text;
  const matcher = new RegExp(`(${tokens.join('|')})`, 'gi');
  return text.split(matcher).map((part, index) =>
    tokens.some((token) => new RegExp(`^${token}$`, 'i').test(part)) ? (
      <mark key={`${part}-${index}`} className="stitch-highlight">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
