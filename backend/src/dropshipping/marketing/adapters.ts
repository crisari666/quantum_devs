import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MarketingPlatform } from '../common/types';
import {
  CampaignDraftInput,
  CampaignResult,
  MarketingAdapter,
} from './marketing.adapter';

abstract class BaseMarketingAdapter implements MarketingAdapter {
  abstract readonly platform: MarketingPlatform;
  abstract readonly displayName: string;
  protected abstract readonly envKeys: string[];

  constructor(protected readonly config: ConfigService) {}

  isConfigured(): boolean {
    return this.envKeys.every((key) => {
      const v = this.config.get<string>(key)?.trim();
      return Boolean(v);
    });
  }

  async createCampaign(input: CampaignDraftInput): Promise<CampaignResult> {
    // Live HTTP clients are intentionally not wired in MVP; always simulate.
    return {
      platform: this.platform,
      externalId: `${this.platform}-sim-${Date.now()}`,
      status: 'simulated',
      dailyBudgetUsd: input.dailyBudgetUsd,
      mode: 'mock',
    };
  }
}

@Injectable()
export class MetaAdsAdapter extends BaseMarketingAdapter {
  readonly platform = 'meta' as const;
  readonly displayName = 'Meta Ads';
  protected readonly envKeys = [
    'META_ADS_ACCESS_TOKEN',
    'META_ADS_AD_ACCOUNT_ID',
  ];

  constructor(config: ConfigService) {
    super(config);
  }
}

@Injectable()
export class GoogleAdsAdapter extends BaseMarketingAdapter {
  readonly platform = 'google' as const;
  readonly displayName = 'Google Ads';
  protected readonly envKeys = [
    'GOOGLE_ADS_CLIENT_ID',
    'GOOGLE_ADS_CLIENT_SECRET',
    'GOOGLE_ADS_REFRESH_TOKEN',
    'GOOGLE_ADS_CUSTOMER_ID',
  ];

  constructor(config: ConfigService) {
    super(config);
  }
}

@Injectable()
export class TikTokAdsAdapter extends BaseMarketingAdapter {
  readonly platform = 'tiktok' as const;
  readonly displayName = 'TikTok Ads';
  protected readonly envKeys = [
    'TIKTOK_ADS_ACCESS_TOKEN',
    'TIKTOK_ADS_ADVERTISER_ID',
  ];

  constructor(config: ConfigService) {
    super(config);
  }
}
