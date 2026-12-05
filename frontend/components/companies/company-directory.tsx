'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/frontend/components/ui/button';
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
import {
  CompanyToolbar,
  DEFAULT_COLUMNS,
  type ColumnVisibility,
} from './company-toolbar';
import {
  MobileFilterSheet,
  type MobileCardExtraFields,
} from './mobile-filter-sheet';
import { InlineStatusDropdown, StatusBadge } from './status-badge';
import { CompanySummary } from './company-summary';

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
  if (record.business) return record.business;
  return '—';
}

function getPrimaryTrack(record: CompanyRecord): string {
  if (record.techRoles.length === 0) return '—';
  if (record.techRoles.length <= 2) return record.techRoles.join(' / ');
  return `${record.techRoles.slice(0, 2).join(' / ')} +${record.techRoles.length - 2}`;
}

export interface CompanyDirectoryProps {
  records: CompanyRecord[];
  mutationsDisabled?: boolean;
  onOpen: (record: CompanyRecord) => void;
  onQuickStatus: (record: CompanyRecord, status: UserStatus) => Promise<void>;
  onAdd?: () => void;
}

export function CompanyDirectory({
  records,
  mutationsDisabled = false,
  onOpen,
  onQuickStatus,
  onAdd,
}: CompanyDirectoryProps) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);
  const [filters, setFilters] = useState<CompanyFilters>(initialFilters);
  const [sortKey, setSortKey] = useState<SortKey>('applicationDeadline');
  const [columns, setColumns] = useState<ColumnVisibility>(DEFAULT_COLUMNS);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [extraFields, setExtraFields] = useState<MobileCardExtraFields>({
    followUpAt: false,
    contactedAt: false,
  });
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const effective = useMemo(
    () => ({ ...filters, query: debounced }),
    [debounced, filters],
  );

  const filtered = useMemo(
    () => sortCompanies(filterCompanies(records, effective), sortKey, 'asc'),
    [records, effective, sortKey],
  );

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
    filters.deadline !== 'all';

  return (
    <div id="company-directory" className="flex flex-col gap-4 lg:gap-6">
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
        sortKey={sortKey}
        onSortKey={(value) => {
          setSortKey(value);
          setPage(1);
        }}
        columns={columns}
        onColumnsChange={setColumns}
        onOpenMobileFilters={() => setMobileFiltersOpen(true)}
      />

      <output className="sr-only" aria-live="polite" aria-atomic="true">
        ผลลัพธ์ {filtered.length} จาก {records.length} บริษัท
      </output>

      {visible.length === 0 ? (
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
      ) : (
        <>
          {/* Desktop Table (>= lg) */}
          <div className="hidden lg:block w-full overflow-x-auto rounded-[12px] bg-surface border border-border">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/50">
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
                      ตำแหน่ง
                    </th>
                  )}
                  {columns.roles && (
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-label-md text-text-secondary whitespace-nowrap"
                    >
                      สายงาน
                    </th>
                  )}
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
                  const deadlineColor =
                    countdown?.tone === 'error'
                      ? 'text-on-status-error-bg'
                      : countdown?.tone === 'warning'
                        ? 'text-on-status-warning-bg'
                        : 'text-text-secondary';

                  return (
                    <tr
                      key={record.id}
                      className="hover:bg-surface-subtle/40 transition-colors duration-state-change"
                    >
                      <td className="py-3 px-4 min-w-[230px] align-top font-body text-body-md font-medium text-text-primary">
                        <button
                          type="button"
                          onClick={() => onOpen(record)}
                          className="text-left hover:text-accent transition-colors duration-state-change cursor-pointer"
                        >
                          <Highlight
                            text={record.companyName}
                            query={debounced}
                          />
                        </button>
                        <CompanySummary record={record} />
                      </td>
                      {columns.position && (
                        <td className="py-3 px-4 font-body text-body-md text-text-secondary max-w-[210px] truncate">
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
                        </td>
                      )}
                      {columns.roles && (
                        <td className="py-3 px-4 font-label text-label-md text-text-secondary max-w-[130px] truncate">
                          <Highlight
                            text={getPrimaryTrack(record)}
                            query={debounced}
                          />
                        </td>
                      )}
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
                          {formatThaiShortDate(record.applicationDeadline)}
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

          {/* Mobile 1-col / Tablet 2-col Cards (< lg, Zero Horizontal Scroll) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-3">
            {visible.map((record) => {
              const countdown = formatDeadlineCountdown(
                record.applicationDeadline,
              );
              const deadlineColor =
                countdown?.tone === 'error'
                  ? 'text-on-status-error-bg'
                  : countdown?.tone === 'warning'
                    ? 'text-on-status-warning-bg'
                    : 'text-text-secondary';

              const deadlineSummary = record.applicationDeadline
                ? countdown && countdown.days <= 7
                  ? `ปิดรับ ${formatThaiShortDate(record.applicationDeadline)} (${countdown.text})`
                  : `ปิดรับ ${formatThaiShortDate(record.applicationDeadline)}`
                : 'ไม่ระบุกำหนดส่ง';

              return (
                <article
                  key={record.id}
                  className="p-4 rounded-[12px] bg-surface border border-border flex flex-col gap-3 transition-colors duration-state-change hover:border-accent/50"
                >
                  <button
                    type="button"
                    onClick={() => onOpen(record)}
                    className="flex items-start justify-between gap-2 text-left cursor-pointer w-full"
                  >
                    <div className="flex flex-col min-w-0">
                      <h2 className="font-title text-title-lg text-text-primary truncate">
                        <Highlight
                          text={record.companyName}
                          query={debounced}
                        />
                      </h2>
                      <p className="font-body text-body-md text-text-secondary truncate">
                        <Highlight
                          text={getPrimaryPosition(record)}
                          query={debounced}
                        />
                      </p>
                    </div>
                    <StatusBadge status={record.announcementStatus} />
                  </button>

                  <CompanySummary record={record} />
                  {(extraFields.followUpAt || extraFields.contactedAt) && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-label text-label-sm text-text-secondary tabular-nums">
                      {extraFields.followUpAt && (
                        <span>
                          ติดตาม: {formatThaiShortDate(record.followUpAt)}
                        </span>
                      )}
                      {extraFields.contactedAt && (
                        <span>
                          ติดต่อ: {formatThaiShortDate(record.contactedAt)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <span
                      className={`font-label text-label-md tabular-nums ${deadlineColor}`}
                    >
                      {deadlineSummary}
                    </span>
                    <InlineStatusDropdown
                      companyName={record.companyName}
                      value={record.userStatus}
                      disabled={mutationsDisabled}
                      saving={savingId === record.id}
                      size="card"
                      onChange={(next) => void quick(record, next)}
                    />
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination when > 1 page */}
          {pages > 1 && (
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
                  className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] border border-border bg-surface text-text-primary hover:bg-surface-subtle disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
                  className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] border border-border bg-surface text-text-primary hover:bg-surface-subtle disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Icon name="chevron_right" size={20} />
                </button>
              </div>
            </footer>
          )}
        </>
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
