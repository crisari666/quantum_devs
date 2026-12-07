import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  StoreProduct,
  StoreProductDocument,
} from './schemas/store-product.schema';

@Injectable()
export class StoreService {
  constructor(
    @InjectModel(StoreProduct.name)
    private readonly productModel: Model<StoreProductDocument>,
  ) {}

  async publish(input: {
    title: string;
    description: string;
    images: string[];
    priceAmount: number;
    priceCurrency: string;
    costAmount: number;
    costCurrency: string;
    marginPercent: number;
    candidateId?: string;
    defaultLocale?: string;
    locales?: string[];
    supplier?: string;
    supplierExternalId?: string;
  }): Promise<StoreProductDocument> {
    return this.productModel.create({
      ...input,
      defaultLocale: input.defaultLocale ?? 'en',
      locales: input.locales?.length ? input.locales : ['en'],
      status: 'published',
    });
  }

  async list(): Promise<StoreProductDocument[]> {
    return this.productModel
      .find({ status: 'published' })
      .sort({ createdAt: -1 })
      .exec();
  }

  async search(q: string, limit = 20): Promise<StoreProductDocument[]> {
    const trimmed = q.trim();
    if (!trimmed) {
      return this.productModel
        .find({ status: 'published' })
        .limit(limit)
        .exec();
    }
    return this.productModel
      .find({
        status: 'published',
        $or: [
          { title: { $regex: trimmed, $options: 'i' } },
          { description: { $regex: trimmed, $options: 'i' } },
        ],
      })
      .limit(limit)
      .exec();
  }

  async get(id: string): Promise<StoreProductDocument> {
    const doc = await this.productModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Store product ${id} not found`);
    return doc;
  }
}
