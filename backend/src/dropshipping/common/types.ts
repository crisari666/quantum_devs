export type SupplierId = 'cj' | 'aliexpress' | 'alibaba';

export type MoneyCurrency = string; // ISO 4217, e.g. USD, EUR, MXN

export interface MoneyAmount {
  amount: number;
  currency: MoneyCurrency;
}

export interface SupplierProduct {
  supplier: SupplierId;
  externalId: string;
  title: string;
  description: string;
  images: string[];
  cost: MoneyAmount;
  shippingEstimate?: MoneyAmount;
  moq?: number;
  leadTimeDays?: number;
  rating?: number;
  url?: string;
  localeHints?: string[];
}

export type ApprovalKind = 'purchase' | 'ads_spend' | 'publish';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type SpendCategory = 'ads' | 'samples' | 'tools';

export type MarketingPlatform = 'meta' | 'google' | 'tiktok';
