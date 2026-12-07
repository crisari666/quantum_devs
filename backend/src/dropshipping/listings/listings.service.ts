import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApprovalsService } from '../approvals/approvals.service';
import { BudgetService } from '../budget/budget.service';
import { PricingService } from '../pricing/pricing.service';
import { SourcingService } from '../sourcing/sourcing.service';
import { StoreService } from '../store/store.service';
import {
  ListingDraft,
  ListingDraftDocument,
} from './schemas/listing-draft.schema';

@Injectable()
export class ListingsService {
  constructor(
    @InjectModel(ListingDraft.name)
    private readonly listingModel: Model<ListingDraftDocument>,
    private readonly sourcing: SourcingService,
    private readonly pricing: PricingService,
    private readonly approvals: ApprovalsService,
    private readonly budget: BudgetService,
    private readonly store: StoreService,
  ) {}

  async draftFromCandidate(
    candidateId: string,
    opts?: { locale?: string; targetMarginPercent?: number },
  ): Promise<ListingDraftDocument> {
    const candidate = await this.sourcing.getCandidate(candidateId);
    const price = this.pricing.suggest({
      costAmount: candidate.costAmount,
      shippingAmount: candidate.shippingAmount,
      currency: candidate.costCurrency,
      targetMarginPercent: opts?.targetMarginPercent,
    });

    const locale = opts?.locale ?? candidate.localeHints[0] ?? 'en';
    const title = candidate.title;
    const description = this.buildDescription(candidate.description, locale);
    const marketingCopy = this.buildMarketingCopy(candidate.title, locale);

    const draft = await this.listingModel.create({
      candidateId: candidate._id,
      title,
      description,
      images: candidate.images,
      suggestedPrice: price.suggestedPrice,
      currency: price.currency,
      marginPercent: price.marginPercent,
      costAmount: price.costAmount,
      shippingAmount: price.shippingAmount,
      meetsMinimumMargin: price.meetsMinimumMargin,
      locales: Array.from(
        new Set([locale, ...candidate.localeHints].filter(Boolean)),
      ),
      status: 'draft',
      marketingCopy,
    });

    candidate.status = 'drafted';
    await candidate.save();
    return draft;
  }

  async list(): Promise<ListingDraftDocument[]> {
    return this.listingModel.find().sort({ createdAt: -1 }).exec();
  }

  async get(id: string): Promise<ListingDraftDocument> {
    const doc = await this.listingModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Listing ${id} not found`);
    return doc;
  }

  /**
   * Mixed autonomy: auto-publish only when price <= AUTO_PUBLISH_MAX_PRICE_USD
   * and margin meets minimum; otherwise enqueue approval.
   */
  async requestPublish(listingId: string): Promise<{
    mode: 'auto_published' | 'approval_required';
    listing: ListingDraftDocument;
    approvalId?: string;
    storeProductId?: string;
  }> {
    const listing = await this.get(listingId);
    if (!listing.meetsMinimumMargin) {
      const approval = await this.approvals.create({
        kind: 'publish',
        title: `Publish blocked by margin: ${listing.title}`,
        summary: `Margin ${listing.marginPercent}% is below minimum. Manual override required.`,
        payload: { listingId: listing.id },
        amountUsd: listing.suggestedPrice,
      });
      listing.status = 'pending_approval';
      await listing.save();
      return {
        mode: 'approval_required',
        listing,
        approvalId: approval.id,
      };
    }

    const autoMax = this.budget.getAutoPublishMaxPriceUsd();
    const canAuto = autoMax > 0 && listing.suggestedPrice <= autoMax;

    if (canAuto) {
      const published = await this.publishListing(listing);
      return {
        mode: 'auto_published',
        listing: published.listing,
        storeProductId: published.storeProductId,
      };
    }

    const approval = await this.approvals.create({
      kind: 'publish',
      title: `Publish listing: ${listing.title}`,
      summary: `Suggested price ${listing.suggestedPrice} ${listing.currency} (margin ${listing.marginPercent}%). Requires human approval.`,
      payload: { listingId: listing.id },
      amountUsd: listing.suggestedPrice,
    });
    listing.status = 'pending_approval';
    await listing.save();
    return {
      mode: 'approval_required',
      listing,
      approvalId: approval.id,
    };
  }

  async publishListing(listing: ListingDraftDocument): Promise<{
    listing: ListingDraftDocument;
    storeProductId: string;
  }> {
    const candidate = await this.sourcing.getCandidate(
      String(listing.candidateId),
    );
    const product = await this.store.publish({
      title: listing.title,
      description: listing.description,
      images: listing.images,
      priceAmount: listing.suggestedPrice,
      priceCurrency: listing.currency,
      costAmount: listing.costAmount,
      costCurrency: listing.currency,
      marginPercent: listing.marginPercent,
      candidateId: String(listing.candidateId),
      locales: listing.locales,
      defaultLocale: listing.locales[0] ?? 'en',
      supplier: candidate.supplier,
      supplierExternalId: candidate.externalId,
    });
    listing.status = 'published';
    await listing.save();
    candidate.status = 'published';
    await candidate.save();
    return { listing, storeProductId: product.id };
  }

  private buildDescription(source: string, locale: string): string {
    const prefix =
      locale.startsWith('es')
        ? 'Envío internacional. Descripción del proveedor: '
        : 'Global shipping available. Supplier description: ';
    return `${prefix}${source}`;
  }

  private buildMarketingCopy(title: string, locale: string): string {
    if (locale.startsWith('es')) {
      return `Descubre ${title}: calidad lista para envío mundial. Oferta limitada.`;
    }
    return `Meet ${title} — quality product ready for worldwide shipping. Limited offer.`;
  }
}
