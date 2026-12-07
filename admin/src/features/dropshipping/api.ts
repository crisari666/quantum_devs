import { apiJson } from '../../lib/api';

export type SearchHit = {
  source: string;
  id: string;
  title: string;
  description: string;
  images: string[];
  priceOrCost: number;
  currency: string;
  kind: string;
};

export type BudgetSnapshot = {
  totalCapUsd: number;
  caps: { ads: number; samples: number; tools: number };
  spent: { ads: number; samples: number; tools: number };
  spentTotalUsd: number;
  remainingTotalUsd: number;
  remainingByCategory: { ads: number; samples: number; tools: number };
};

export type Approval = {
  _id: string;
  kind: string;
  status: string;
  title: string;
  summary: string;
  amountUsd?: number;
  createdAt?: string;
};

export type Candidate = {
  _id: string;
  supplier: string;
  externalId: string;
  title: string;
  description: string;
  costAmount: number;
  costCurrency: string;
  status: string;
};

export type Listing = {
  _id: string;
  title: string;
  suggestedPrice: number;
  currency: string;
  marginPercent: number;
  status: string;
  meetsMinimumMargin: boolean;
  marketingCopy?: string;
};

export type Health = {
  ok: boolean;
  market: string;
  minMarginPercent: number;
  budget: BudgetSnapshot;
  suppliers: Array<{ id: string; displayName: string; configured: boolean; searchable: boolean }>;
  marketing: Array<{ platform: string; displayName: string; configured: boolean; mode: string }>;
};

export function dropshippingApi(token: string) {
  const auth = { token };
  return {
    health: () => apiJson<Health>('/dropshipping/health', auth),
    search: (q: string, source = 'all') =>
      apiJson<SearchHit[]>(
        `/dropshipping/search?q=${encodeURIComponent(q)}&source=${encodeURIComponent(source)}`,
        auth,
      ),
    research: (supplier: string, externalId: string) =>
      apiJson<Candidate>('/dropshipping/sourcing/research', {
        ...auth,
        method: 'POST',
        body: JSON.stringify({ supplier, externalId }),
      }),
    candidates: () => apiJson<Candidate[]>('/dropshipping/candidates', auth),
    draftListing: (candidateId: string, locale = 'en') =>
      apiJson<Listing>(`/dropshipping/candidates/${candidateId}/draft-listing`, {
        ...auth,
        method: 'POST',
        body: JSON.stringify({ locale }),
      }),
    listings: () => apiJson<Listing[]>('/dropshipping/listings', auth),
    requestPublish: (listingId: string) =>
      apiJson<{ mode: string; approvalId?: string }>(
        `/dropshipping/listings/${listingId}/request-publish`,
        { ...auth, method: 'POST' },
      ),
    approvals: (status = 'pending') =>
      apiJson<Approval[]>(
        `/dropshipping/approvals?status=${encodeURIComponent(status)}`,
        auth,
      ),
    decide: (id: string, decision: 'approved' | 'rejected') =>
      apiJson<{ effect: string }>(`/dropshipping/approvals/${id}/decide`, {
        ...auth,
        method: 'POST',
        body: JSON.stringify({ decision, decidedBy: 'admin' }),
      }),
    budget: () => apiJson<BudgetSnapshot>('/dropshipping/budget', auth),
    storeProducts: () => apiJson<unknown[]>('/dropshipping/store/products', auth),
    proposeCampaign: (body: {
      platform: string;
      name: string;
      dailyBudgetUsd: number;
      headline: string;
      body: string;
    }) =>
      apiJson<{ mode: string; approvalId?: string }>('/dropshipping/marketing/campaigns', {
        ...auth,
        method: 'POST',
        body: JSON.stringify(body),
      }),
    requestPurchase: (candidateId: string, amountUsd: number) =>
      apiJson<Approval>('/dropshipping/purchases/request', {
        ...auth,
        method: 'POST',
        body: JSON.stringify({ candidateId, amountUsd }),
      }),
  };
}
