import { MarketingPlatform } from '../common/types';

export interface CampaignDraftInput {
  name: string;
  dailyBudgetUsd: number;
  headline: string;
  body: string;
  landingUrl?: string;
}

export interface CampaignResult {
  platform: MarketingPlatform;
  externalId: string;
  status: 'draft' | 'active' | 'simulated';
  dailyBudgetUsd: number;
  mode: 'live' | 'mock';
}

export interface MarketingAdapter {
  readonly platform: MarketingPlatform;
  readonly displayName: string;
  isConfigured(): boolean;
  createCampaign(input: CampaignDraftInput): Promise<CampaignResult>;
}
