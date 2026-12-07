import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ApprovalsService } from './approvals/approvals.service';
import {
  ApprovalRequest,
  ApprovalRequestSchema,
} from './approvals/schemas/approval-request.schema';
import { BudgetService } from './budget/budget.service';
import {
  BudgetLedger,
  BudgetLedgerSchema,
} from './budget/schemas/budget-ledger.schema';
import { DropshippingController } from './dropshipping.controller';
import { ListingsService } from './listings/listings.service';
import {
  ListingDraft,
  ListingDraftSchema,
} from './listings/schemas/listing-draft.schema';
import {
  GoogleAdsAdapter,
  MetaAdsAdapter,
  TikTokAdsAdapter,
} from './marketing/adapters';
import { MarketingService } from './marketing/marketing.service';
import { OrchestratorService } from './orchestrator.service';
import { PricingService } from './pricing/pricing.service';
import { SearchService } from './search/search.service';
import { CjDropshippingAdapter } from './sourcing/cj.adapter';
import {
  ProductCandidate,
  ProductCandidateSchema,
} from './sourcing/schemas/product-candidate.schema';
import { SourcingService } from './sourcing/sourcing.service';
import {
  AlibabaStubAdapter,
  AliExpressStubAdapter,
} from './sourcing/stub.adapters';
import {
  StoreProduct,
  StoreProductSchema,
} from './store/schemas/store-product.schema';
import { StoreService } from './store/store.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProductCandidate.name, schema: ProductCandidateSchema },
      { name: ListingDraft.name, schema: ListingDraftSchema },
      { name: StoreProduct.name, schema: StoreProductSchema },
      { name: ApprovalRequest.name, schema: ApprovalRequestSchema },
      { name: BudgetLedger.name, schema: BudgetLedgerSchema },
    ]),
  ],
  controllers: [DropshippingController],
  providers: [
    PricingService,
    BudgetService,
    ApprovalsService,
    StoreService,
    CjDropshippingAdapter,
    AliExpressStubAdapter,
    AlibabaStubAdapter,
    SourcingService,
    ListingsService,
    MetaAdsAdapter,
    GoogleAdsAdapter,
    TikTokAdsAdapter,
    MarketingService,
    SearchService,
    OrchestratorService,
  ],
  exports: [
    SourcingService,
    StoreService,
    SearchService,
    BudgetService,
    ApprovalsService,
  ],
})
export class DropshippingModule {}
