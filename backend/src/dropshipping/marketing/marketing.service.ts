import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalsService } from '../approvals/approvals.service';
import { BudgetService } from '../budget/budget.service';
import { MarketingPlatform } from '../common/types';
import {
  GoogleAdsAdapter,
  MetaAdsAdapter,
  TikTokAdsAdapter,
} from './adapters';
import {
  CampaignDraftInput,
  CampaignResult,
  MarketingAdapter,
} from './marketing.adapter';

@Injectable()
export class MarketingService {
  private readonly adapters: Map<MarketingPlatform, MarketingAdapter>;

  constructor(
    private readonly meta: MetaAdsAdapter,
    private readonly google: GoogleAdsAdapter,
    private readonly tiktok: TikTokAdsAdapter,
    private readonly budget: BudgetService,
    private readonly approvals: ApprovalsService,
  ) {
    this.adapters = new Map<MarketingPlatform, MarketingAdapter>([
      ['meta', this.meta],
      ['google', this.google],
      ['tiktok', this.tiktok],
    ]);
  }

  listPlatforms() {
    return [...this.adapters.values()].map((a) => ({
      platform: a.platform,
      displayName: a.displayName,
      configured: a.isConfigured(),
      mode: a.isConfigured() ? 'credentials_present_simulating' : 'mock',
    }));
  }

  getAdapter(platform: MarketingPlatform): MarketingAdapter {
    const adapter = this.adapters.get(platform);
    if (!adapter) {
      throw new NotFoundException(`Unknown marketing platform: ${platform}`);
    }
    return adapter;
  }

  /**
   * Low-risk: always builds campaign payload.
   * Spending: auto only if dailyBudget <= AUTO_ADS_MAX_USD; else approval + budget check.
   */
  async proposeOrSpend(
    platform: MarketingPlatform,
    input: CampaignDraftInput,
  ): Promise<{
    mode: 'auto_spent' | 'approval_required' | 'draft_only';
    campaign?: CampaignResult;
    approvalId?: string;
  }> {
    const adapter = this.getAdapter(platform);
    const autoMax = this.budget.getAutoAdsMaxUsd();

    if (input.dailyBudgetUsd <= 0) {
      const campaign = await adapter.createCampaign(input);
      return { mode: 'draft_only', campaign };
    }

    if (autoMax > 0 && input.dailyBudgetUsd <= autoMax) {
      await this.budget.assertCanSpend('ads', input.dailyBudgetUsd);
      const campaign = await adapter.createCampaign(input);
      await this.budget.recordSpend(
        'ads',
        input.dailyBudgetUsd,
        `Auto ads ${platform}: ${input.name}`,
        campaign.externalId,
      );
      return { mode: 'auto_spent', campaign };
    }

    const approval = await this.approvals.create({
      kind: 'ads_spend',
      title: `Ads spend on ${platform}: ${input.name}`,
      summary: `Daily budget $${input.dailyBudgetUsd}. Headline: ${input.headline}`,
      payload: { platform, ...input },
      amountUsd: input.dailyBudgetUsd,
    });
    return { mode: 'approval_required', approvalId: approval.id };
  }

  async executeApprovedAds(
    platform: MarketingPlatform,
    input: CampaignDraftInput,
    approvalId: string,
  ): Promise<CampaignResult> {
    await this.budget.assertCanSpend('ads', input.dailyBudgetUsd);
    const campaign = await this.getAdapter(platform).createCampaign(input);
    await this.budget.recordSpend(
      'ads',
      input.dailyBudgetUsd,
      `Approved ads ${platform}: ${input.name}`,
      approvalId,
    );
    return campaign;
  }
}
