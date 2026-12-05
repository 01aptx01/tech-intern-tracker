'use client';
import { useQuery } from '@tanstack/react-query';
import type { CompaniesResponse } from '@/shared/types/api';
import { fetchCompanies } from '@/frontend/api/companies';
export const companiesKey = ['companies'] as const;
export function useCompanies(
  initialData: CompaniesResponse,
  queryFn = fetchCompanies,
  cloudSync = false,
) {
  return useQuery({
    queryKey: companiesKey,
    queryFn,
    initialData,
    refetchInterval: cloudSync ? 60_000 : 30_000,
    ...(cloudSync
      ? {
          refetchOnWindowFocus: 'always',
          refetchOnReconnect: 'always',
        }
      : {}),
  });
}
