'use client';
import { useQuery } from '@tanstack/react-query';
import type { CompaniesResponse } from '@/shared/types/api';
import { fetchCompanies } from '@/frontend/api/companies';
export const companiesKey = ['companies'] as const;
export function useCompanies(
  initialData: CompaniesResponse,
  queryFn = fetchCompanies,
) {
  return useQuery({
    queryKey: companiesKey,
    queryFn,
    initialData,
    refetchInterval: 30_000,
  });
}
