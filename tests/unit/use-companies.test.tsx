// @vitest-environment jsdom
import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { useCompanies } from '@/frontend/hooks/use-companies';
import type { CompaniesResponse } from '@/shared/types/api';

const initialData: CompaniesResponse = {
  data: { records: [], total: 0, syncStatus: 'synced' },
  meta: { version: 'initial', lastModifiedAt: '2026-01-01T00:00:00Z' },
};

afterEach(() => {
  cleanup();
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

it('syncs cloud records each minute while focused and refreshes on return and reconnect', async () => {
  vi.useFakeTimers();
  focusManager.setFocused(true);
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 15_000 } },
  });
  const readCompanies = vi.fn(async () => initialData);
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  renderHook(() => useCompanies(initialData, readCompanies, true), { wrapper });

  await act(async () => {
    await vi.advanceTimersByTimeAsync(59_999);
  });
  expect(readCompanies).not.toHaveBeenCalled();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(readCompanies).toHaveBeenCalledTimes(1);

  await act(async () => {
    focusManager.setFocused(false);
    await vi.advanceTimersByTimeAsync(60_000);
  });
  expect(readCompanies).toHaveBeenCalledTimes(1);
  await act(async () => {
    focusManager.setFocused(true);
  });
  expect(readCompanies).toHaveBeenCalledTimes(2);

  await act(async () => {
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
  });
  expect(readCompanies).toHaveBeenCalledTimes(3);
});
