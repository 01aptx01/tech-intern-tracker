import type {
  ApiError,
  ApiSuccess,
  CompaniesResponse,
} from '@/shared/types/api';
import type { CompanyInput, CompanyRecord } from '@/shared/types/company';

export class ClientApiError extends Error {
  constructor(
    public readonly detail: ApiError['error'],
    public readonly status: number,
  ) {
    super(detail.message);
  }
}

export async function parseCompanyResponse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T | ApiError;
  if (!response.ok)
    throw new ClientApiError((body as ApiError).error, response.status);
  return body as T;
}

export const companyMutationHeaders = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'tech-intern-tracker',
};

type CompanyMutation = ApiSuccess<{
  record: CompanyRecord;
  records: CompanyRecord[];
  total: number;
}>;

export function createCompaniesClient(request: typeof fetch = fetch) {
  return {
    fetchCompanies: () =>
      request('/api/companies', { cache: 'no-store' }).then(
        parseCompanyResponse<CompaniesResponse>,
      ),
    createCompany: (baseVersion: string, record: CompanyInput) =>
      request('/api/companies', {
        method: 'POST',
        headers: companyMutationHeaders,
        body: JSON.stringify({ baseVersion, record }),
      }).then(parseCompanyResponse<CompanyMutation>),
    patchCompany: (
      id: string,
      baseVersion: string,
      changes: Partial<CompanyInput>,
    ) =>
      request('/api/companies/' + encodeURIComponent(id), {
        method: 'PATCH',
        headers: companyMutationHeaders,
        body: JSON.stringify({ baseVersion, changes }),
      }).then(parseCompanyResponse<CompanyMutation>),
    removeCompany: (
      id: string,
      baseVersion: string,
      confirmationName: string,
    ) =>
      request('/api/companies/' + encodeURIComponent(id), {
        method: 'DELETE',
        headers: companyMutationHeaders,
        body: JSON.stringify({ baseVersion, confirmationName }),
      }).then(
        parseCompanyResponse<
          ApiSuccess<{ records: CompanyRecord[]; total: number }>
        >,
      ),
  };
}

export const httpCompanies = createCompaniesClient();
export const { fetchCompanies, createCompany, patchCompany, removeCompany } =
  httpCompanies;
export type CompaniesClient = ReturnType<typeof createCompaniesClient>;
