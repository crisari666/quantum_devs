import { SupplierId, SupplierProduct } from '../common/types';

export interface SupplierSearchQuery {
  q: string;
  locale?: string;
  currency?: string;
  limit?: number;
}

export interface SupplierAdapter {
  readonly id: SupplierId;
  readonly displayName: string;
  isConfigured(): boolean;
  search(query: SupplierSearchQuery): Promise<SupplierProduct[]>;
  getById(externalId: string): Promise<SupplierProduct | null>;
}
