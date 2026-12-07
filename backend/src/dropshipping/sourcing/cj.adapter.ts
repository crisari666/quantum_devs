import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupplierProduct } from '../common/types';
import { SupplierAdapter, SupplierSearchQuery } from './supplier.adapter';

const MOCK_CATALOG: SupplierProduct[] = [
  {
    supplier: 'cj',
    externalId: 'cj-mock-1001',
    title: 'Wireless Earbuds Pro',
    description:
      'Bluetooth 5.3 earbuds with noise isolation and 24h case battery. Global warehouse shipping.',
    images: ['https://placehold.co/600x600/png?text=Earbuds'],
    cost: { amount: 8.5, currency: 'USD' },
    shippingEstimate: { amount: 3.2, currency: 'USD' },
    moq: 1,
    leadTimeDays: 7,
    rating: 4.6,
    url: 'https://cjdropshipping.com/product/mock-earbuds',
    localeHints: ['en', 'es', 'pt'],
  },
  {
    supplier: 'cj',
    externalId: 'cj-mock-1002',
    title: 'Portable LED Desk Lamp',
    description:
      'USB-C rechargeable desk lamp with 3 color temperatures. Compact for global dropship.',
    images: ['https://placehold.co/600x600/png?text=Lamp'],
    cost: { amount: 6.1, currency: 'USD' },
    shippingEstimate: { amount: 4.0, currency: 'USD' },
    moq: 1,
    leadTimeDays: 9,
    rating: 4.4,
    url: 'https://cjdropshipping.com/product/mock-lamp',
    localeHints: ['en', 'es', 'fr', 'de'],
  },
  {
    supplier: 'cj',
    externalId: 'cj-mock-1003',
    title: 'Silicone Kitchen Utensil Set',
    description:
      'Heat-resistant 5-piece silicone utensil set. Food-grade materials.',
    images: ['https://placehold.co/600x600/png?text=Kitchen'],
    cost: { amount: 4.75, currency: 'USD' },
    shippingEstimate: { amount: 5.5, currency: 'USD' },
    moq: 1,
    leadTimeDays: 12,
    rating: 4.2,
    url: 'https://cjdropshipping.com/product/mock-kitchen',
    localeHints: ['en', 'es'],
  },
  {
    supplier: 'cj',
    externalId: 'cj-mock-1004',
    title: 'Yoga Resistance Bands Pack',
    description:
      'Set of 5 latex-free resistance bands with carry pouch. Multi-language packaging available.',
    images: ['https://placehold.co/600x600/png?text=Bands'],
    cost: { amount: 3.9, currency: 'USD' },
    shippingEstimate: { amount: 2.8, currency: 'USD' },
    moq: 1,
    leadTimeDays: 8,
    rating: 4.7,
    url: 'https://cjdropshipping.com/product/mock-bands',
    localeHints: ['en', 'es', 'ja'],
  },
  {
    supplier: 'cj',
    externalId: 'cj-mock-1005',
    title: 'Smartwatch Fitness Tracker',
    description:
      'IP68 fitness watch with heart-rate sensor and multi-sport modes.',
    images: ['https://placehold.co/600x600/png?text=Watch'],
    cost: { amount: 14.2, currency: 'USD' },
    shippingEstimate: { amount: 3.5, currency: 'USD' },
    moq: 1,
    leadTimeDays: 10,
    rating: 4.3,
    url: 'https://cjdropshipping.com/product/mock-watch',
    localeHints: ['en', 'es', 'zh'],
  },
];

@Injectable()
export class CjDropshippingAdapter implements SupplierAdapter {
  readonly id = 'cj' as const;
  readonly displayName = 'CJ Dropshipping';
  private readonly logger = new Logger(CjDropshippingAdapter.name);
  private readonly apiKey: string | undefined;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('CJ_DROPSHIPPING_API_KEY')?.trim();
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async search(query: SupplierSearchQuery): Promise<SupplierProduct[]> {
    if (this.isConfigured()) {
      this.logger.warn(
        'CJ_DROPSHIPPING_API_KEY set but live HTTP client is not wired in MVP; using mock catalog filtered by query.',
      );
    }
    return this.mockSearch(query);
  }

  async getById(externalId: string): Promise<SupplierProduct | null> {
    return MOCK_CATALOG.find((p) => p.externalId === externalId) ?? null;
  }

  private mockSearch(query: SupplierSearchQuery): SupplierProduct[] {
    const q = query.q.trim().toLowerCase();
    const limit = query.limit ?? 20;
    const currency = (query.currency ?? 'USD').toUpperCase();
    const filtered = MOCK_CATALOG.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.externalId.toLowerCase().includes(q),
    ).slice(0, limit);

    return filtered.map((p) => ({
      ...p,
      cost: { ...p.cost, currency },
      shippingEstimate: p.shippingEstimate
        ? { ...p.shippingEstimate, currency }
        : undefined,
    }));
  }
}
