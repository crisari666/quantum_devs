import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalsService } from './approvals/approvals.service';
import { BudgetService } from './budget/budget.service';
import { ListingsService } from './listings/listings.service';
import { MarketingPlatform } from './common/types';
import { MarketingService } from './marketing/marketing.service';
import { SourcingService } from './sourcing/sourcing.service';
import { SupplierId } from './common/types';

@Injectable()
export class OrchestratorService {
  constructor(
    private readonly sourcing: SourcingService,
    private readonly listings: ListingsService,
    private readonly approvals: ApprovalsService,
    private readonly budget: BudgetService,
    private readonly marketing: MarketingService,
  ) {}

  async researchSupplierProduct(
    supplier: SupplierId,
    externalId: string,
  ) {
    const product = await this.sourcing.getAdapter(supplier).getById(externalId);
    if (!product) {
      // Fallback: search and pick exact id
      const found = await this.sourcing.searchSuppliers({
        q: externalId,
        suppliers: [supplier],
        limit: 50,
      });
      const match = found.find((p) => p.externalId === externalId);
      if (!match) {
        throw new NotFoundException(
          `Product ${externalId} not found on ${supplier}`,
        );
      }
      return this.sourcing.researchFromSupplierProduct(match);
    }
    return this.sourcing.researchFromSupplierProduct(product);
  }

  /** Purchases always require approval (high risk / money out). */
  async requestPurchase(input: {
    candidateId: string;
    amountUsd: number;
    note?: string;
  }) {
    const candidate = await this.sourcing.getCandidate(input.candidateId);
    await this.budget.assertCanSpend('samples', input.amountUsd);
    const approval = await this.approvals.create({
      kind: 'purchase',
      title: `Purchase sample: ${candidate.title}`,
      summary:
        input.note ??
        `Buy sample/MOQ from ${candidate.supplier} (${candidate.externalId}) for $${input.amountUsd}`,
      payload: {
        candidateId: candidate.id,
        supplier: candidate.supplier,
        externalId: candidate.externalId,
        amountUsd: input.amountUsd,
      },
      amountUsd: input.amountUsd,
    });
    return approval;
  }

  async decideApproval(
    id: string,
    decision: 'approved' | 'rejected',
    decidedBy?: string,
    decisionNote?: string,
  ) {
    const approval = await this.approvals.decide(
      id,
      decision,
      decidedBy,
      decisionNote,
    );

    if (decision === 'rejected') {
      return { approval, effect: 'none' as const };
    }

    if (approval.kind === 'publish') {
      const listingId = String(approval.payload.listingId ?? '');
      if (!listingId) {
        throw new BadRequestException('publish approval missing listingId');
      }
      const listing = await this.listings.get(listingId);
      const published = await this.listings.publishListing(listing);
      return {
        approval,
        effect: 'published' as const,
        storeProductId: published.storeProductId,
      };
    }

    if (approval.kind === 'purchase') {
      const amountUsd = Number(approval.amountUsd ?? 0);
      await this.budget.recordSpend(
        'samples',
        amountUsd,
        `Approved purchase: ${approval.title}`,
        approval.id,
      );
      return { approval, effect: 'purchase_recorded' as const };
    }

    if (approval.kind === 'ads_spend') {
      const platform = approval.payload.platform as MarketingPlatform;
      const name = String(approval.payload.name ?? approval.title);
      const dailyBudgetUsd = Number(
        approval.payload.dailyBudgetUsd ?? approval.amountUsd ?? 0,
      );
      const headline = String(approval.payload.headline ?? name);
      const body = String(approval.payload.body ?? '');
      const landingUrl =
        typeof approval.payload.landingUrl === 'string'
          ? approval.payload.landingUrl
          : undefined;
      const campaign = await this.marketing.executeApprovedAds(
        platform,
        { name, dailyBudgetUsd, headline, body, landingUrl },
        approval.id,
      );
      return { approval, effect: 'ads_spent' as const, campaign };
    }

    return { approval, effect: 'none' as const };
  }
}
