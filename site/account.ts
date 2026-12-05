import {
  companyMutationHeaders,
  createCompaniesClient,
  parseCompanyResponse,
} from '@/frontend/api/companies';
import type { CompanyRecord } from '@/shared/types/company';

export interface SiteAccount {
  accountId: string;
  email: string;
}

export async function readSiteAccount(): Promise<SiteAccount | null> {
  const response = await fetch('/api/site/session', { cache: 'no-store' });
  if (
    response.ok &&
    !response.headers.get('content-type')?.includes('application/json')
  ) {
    // Vite's standalone development server serves the client without a Worker.
    return null;
  }
  return parseCompanyResponse<SiteAccount | null>(response);
}

export function siteAccountLink(action: 'signin' | 'signout') {
  const returnTo = window.location.pathname + window.location.search;
  return (
    '/' + action + '-with-chatgpt?return_to=' + encodeURIComponent(returnTo)
  );
}

export function cloudTracker(account: SiteAccount) {
  const request: typeof fetch = async (resource, init) => {
    const headers = new Headers(init?.headers);
    headers.set('X-Tracker-Account', account.accountId);
    const response = await fetch(resource, { ...init, headers });
    if (response.status === 401) window.location.reload();
    return response;
  };
  const client = createCompaniesClient(request);
  return {
    client,
    async importRecords(records: CompanyRecord[], browserId?: string) {
      const { meta } = await client.fetchCompanies();
      const response = await request('/api/site/import', {
        method: 'POST',
        headers: companyMutationHeaders,
        body: JSON.stringify({ baseVersion: meta.version, records, browserId }),
      });
      return parseCompanyResponse<{ added: number; skipped: number }>(response);
    },
  };
}

export function localTrackerId() {
  const key = 'intern-tracker-browser-id';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}
