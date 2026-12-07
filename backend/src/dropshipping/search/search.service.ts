import { Injectable } from '@nestjs/common';
import { SupplierId } from '../common/types';
import { SourcingService } from '../sourcing/sourcing.service';
import { StoreService } from '../store/store.service';

export type SearchSource = 'all' | 'store' | SupplierId;

export interface UnifiedSearchHit {
  source: 'store' | SupplierId;
  id: string;
  title: string;
  description: string;
  images: string[];
  priceOrCost: number;
  currency: string;
  kind: 'store_product' | 'supplier_product';
}

@Injectable()
export class SearchService {
  constructor(
    private readonly sourcing: SourcingService,
    private readonly store: StoreService,
  ) {}

  async search(params: {
    q: string;
    source?: SearchSource;
    currency?: string;
    locale?: string;
    limit?: number;
  }): Promise<UnifiedSearchHit[]> {
    const limit = params.limit ?? 20;
    const source = params.source ?? 'all';
    const hits: UnifiedSearchHit[] = [];

    const wantStore = source === 'all' || source === 'store';
    const wantSuppliers =
      source === 'all' ||
      source === 'cj' ||
      source === 'aliexpress' ||
      source === 'alibaba';

    if (wantStore) {
      const products = await this.store.search(params.q, limit);
      for (const p of products) {
        hits.push({
          source: 'store',
          id: p.id,
          title: p.title,
          description: p.description,
          images: p.images,
          priceOrCost: p.priceAmount,
          currency: p.priceCurrency,
          kind: 'store_product',
        });
      }
    }

    if (wantSuppliers) {
      const suppliers: SupplierId[] =
        source === 'all'
          ? ['cj', 'aliexpress', 'alibaba']
          : [source as SupplierId];
      const products = await this.sourcing.searchSuppliers({
        q: params.q,
        currency: params.currency ?? 'USD',
        locale: params.locale,
        limit,
        suppliers,
      });
      for (const p of products) {
        hits.push({
          source: p.supplier,
          id: p.externalId,
          title: p.title,
          description: p.description,
          images: p.images,
          priceOrCost: p.cost.amount,
          currency: p.cost.currency,
          kind: 'supplier_product',
        });
      }
    }

    return hits.slice(0, limit);
  }
}
