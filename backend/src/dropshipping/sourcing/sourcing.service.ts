import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SupplierId, SupplierProduct } from '../common/types';
import {
  ProductCandidate,
  ProductCandidateDocument,
} from './schemas/product-candidate.schema';
import { AlibabaStubAdapter } from './stub.adapters';
import { AliExpressStubAdapter } from './stub.adapters';
import { CjDropshippingAdapter } from './cj.adapter';
import { SupplierAdapter, SupplierSearchQuery } from './supplier.adapter';

@Injectable()
export class SourcingService {
  private readonly adapters: Map<SupplierId, SupplierAdapter>;

  constructor(
    private readonly cj: CjDropshippingAdapter,
    private readonly aliexpress: AliExpressStubAdapter,
    private readonly alibaba: AlibabaStubAdapter,
    @InjectModel(ProductCandidate.name)
    private readonly candidateModel: Model<ProductCandidateDocument>,
  ) {
    this.adapters = new Map<SupplierId, SupplierAdapter>([
      ['cj', this.cj],
      ['aliexpress', this.aliexpress],
      ['alibaba', this.alibaba],
    ]);
  }

  listSuppliers() {
    return [...this.adapters.values()].map((a) => ({
      id: a.id,
      displayName: a.displayName,
      configured: a.isConfigured(),
      searchable: a.id === 'cj',
    }));
  }

  getAdapter(id: SupplierId): SupplierAdapter {
    const adapter = this.adapters.get(id);
    if (!adapter) {
      throw new NotFoundException(`Unknown supplier: ${id}`);
    }
    return adapter;
  }

  async searchSuppliers(
    query: SupplierSearchQuery & { suppliers?: SupplierId[] },
  ): Promise<SupplierProduct[]> {
    const targets = query.suppliers?.length
      ? query.suppliers
      : (['cj', 'aliexpress', 'alibaba'] as SupplierId[]);
    const results: SupplierProduct[] = [];
    for (const id of targets) {
      const adapter = this.adapters.get(id);
      if (!adapter) continue;
      const found = await adapter.search(query);
      results.push(...found);
    }
    return results;
  }

  async researchFromSupplierProduct(
    product: SupplierProduct,
  ): Promise<ProductCandidateDocument> {
    const existing = await this.candidateModel
      .findOne({
        supplier: product.supplier,
        externalId: product.externalId,
      })
      .exec();
    if (existing) {
      return existing;
    }
    return this.candidateModel.create({
      supplier: product.supplier,
      externalId: product.externalId,
      title: product.title,
      description: product.description,
      images: product.images,
      costAmount: product.cost.amount,
      costCurrency: product.cost.currency,
      shippingAmount: product.shippingEstimate?.amount,
      shippingCurrency: product.shippingEstimate?.currency,
      moq: product.moq,
      leadTimeDays: product.leadTimeDays,
      rating: product.rating,
      sourceUrl: product.url,
      localeHints: product.localeHints ?? [],
      status: 'researched',
    });
  }

  async listCandidates(): Promise<ProductCandidateDocument[]> {
    return this.candidateModel.find().sort({ createdAt: -1 }).exec();
  }

  async getCandidate(id: string): Promise<ProductCandidateDocument> {
    const doc = await this.candidateModel.findById(id).exec();
    if (!doc) {
      throw new NotFoundException(`Candidate ${id} not found`);
    }
    return doc;
  }
}
