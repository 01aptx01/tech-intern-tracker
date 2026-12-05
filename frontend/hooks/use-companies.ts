"use client";
import { useQuery } from "@tanstack/react-query";
import type { CompaniesResponse } from "@/shared/types/api";
import { fetchCompanies } from "@/frontend/api/companies";
export const companiesKey = ["companies"] as const;
export function useCompanies(initialData: CompaniesResponse) {
  return useQuery({ queryKey: companiesKey, queryFn: fetchCompanies, initialData, refetchInterval: 30_000 });
}
