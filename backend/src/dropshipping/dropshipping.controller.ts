import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApprovalsService } from './approvals/approvals.service';
import { BudgetService } from './budget/budget.service';
import {
  CampaignProposeDto,
  DecideApprovalDto,
  DraftListingDto,
  PurchaseRequestDto,
  ResearchDto,
  SearchQueryDto,
  UpdateBudgetCapsDto,
} from './dto/dropshipping.dto';
import { ListingsService } from './listings/listings.service';
import { MarketingService } from './marketing/marketing.service';
import { OrchestratorService } from './orchestrator.service';
import { PricingService } from './pricing/pricing.service';
import { SearchService } from './search/search.service';
import { SourcingService } from './sourcing/sourcing.service';
import { StoreService } from './store/store.service';

@ApiTags('dropshipping')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
@Controller('dropshipping')
export class DropshippingController {
  constructor(
    private readonly search: SearchService,
    private readonly sourcing: SourcingService,
    private readonly listings: ListingsService,
    private readonly approvals: ApprovalsService,
    private readonly budget: BudgetService,
    private readonly marketing: MarketingService,
    private readonly store: StoreService,
    private readonly orchestrator: OrchestratorService,
    private readonly pricing: PricingService,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Dropshipping MVP health + policy snapshot' })
  async health() {
    const budget = await this.budget.getSnapshot();
    return {
      ok: true,
      market: 'global',
      store: 'own',
      minMarginPercent: this.pricing.getMinimumMarginPercent(),
      autoPublishMaxPriceUsd: this.budget.getAutoPublishMaxPriceUsd(),
      autoAdsMaxUsd: this.budget.getAutoAdsMaxUsd(),
      budget,
      suppliers: this.sourcing.listSuppliers(),
      marketing: this.marketing.listPlatforms(),
    };
  }

  @Get('search')
  @ApiOperation({
    summary: 'Unified product search (store catalog + suppliers)',
  })
  searchProducts(@Query() query: SearchQueryDto) {
    return this.search.search(query);
  }

  @Get('suppliers')
  listSuppliers() {
    return this.sourcing.listSuppliers();
  }

  @Post('sourcing/research')
  @ApiOperation({
    summary: 'Research a supplier product into a candidate (auto, low risk)',
  })
  research(@Body() body: ResearchDto) {
    return this.orchestrator.researchSupplierProduct(
      body.supplier,
      body.externalId,
    );
  }

  @Get('candidates')
  listCandidates() {
    return this.sourcing.listCandidates();
  }

  @Post('candidates/:id/draft-listing')
  @ApiOperation({
    summary: 'Auto-draft listing + price suggestion (low risk)',
  })
  draftListing(@Param('id') id: string, @Body() body: DraftListingDto) {
    return this.listings.draftFromCandidate(id, body);
  }

  @Get('listings')
  listListings() {
    return this.listings.list();
  }

  @Post('listings/:id/request-publish')
  @ApiOperation({
    summary:
      'Request publish — auto under threshold, else approval queue',
  })
  requestPublish(@Param('id') id: string) {
    return this.listings.requestPublish(id);
  }

  @Post('purchases/request')
  @ApiOperation({ summary: 'Request supplier purchase (always needs approval)' })
  requestPurchase(@Body() body: PurchaseRequestDto) {
    return this.orchestrator.requestPurchase(body);
  }

  @Get('approvals')
  listApprovals(@Query('status') status?: string) {
    return this.approvals.list(status);
  }

  @Post('approvals/:id/decide')
  decide(@Param('id') id: string, @Body() body: DecideApprovalDto) {
    return this.orchestrator.decideApproval(
      id,
      body.decision,
      body.decidedBy,
      body.decisionNote,
    );
  }

  @Get('budget')
  getBudget() {
    return this.budget.getSnapshot();
  }

  @Patch('budget/caps')
  @ApiOperation({
    summary: 'Update in-memory spend caps (restart reloads env defaults)',
  })
  async updateCaps(@Body() body: UpdateBudgetCapsDto) {
    this.budget.updateCaps(body);
    return this.budget.getSnapshot();
  }

  @Get('marketing/platforms')
  marketingPlatforms() {
    return this.marketing.listPlatforms();
  }

  @Post('marketing/campaigns')
  @ApiOperation({
    summary:
      'Propose campaign — draft/auto-spend under threshold or enqueue approval',
  })
  proposeCampaign(@Body() body: CampaignProposeDto) {
    const { platform, ...input } = body;
    return this.marketing.proposeOrSpend(platform, input);
  }

  @Get('store/products')
  storeProducts() {
    return this.store.list();
  }
}
