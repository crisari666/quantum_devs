import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PriceSuggestionInput {
  costAmount: number;
  shippingAmount?: number;
  paymentFeePercent?: number;
  platformFeePercent?: number;
  currency: string;
  targetMarginPercent?: number;
}

export interface PriceSuggestion {
  costAmount: number;
  shippingAmount: number;
  feesAmount: number;
  suggestedPrice: number;
  marginPercent: number;
  marginAmount: number;
  currency: string;
  meetsMinimumMargin: boolean;
  minimumMarginPercent: number;
}

@Injectable()
export class PricingService {
  constructor(private readonly config: ConfigService) {}

  getMinimumMarginPercent(): number {
    const raw = this.config.get<string>('DROPSHIPPING_MIN_MARGIN_PERCENT');
    const n = raw !== undefined ? Number(raw) : 25;
    return Number.isFinite(n) && n >= 0 ? n : 25;
  }

  suggest(input: PriceSuggestionInput): PriceSuggestion {
    const minMargin = this.getMinimumMarginPercent();
    const target =
      input.targetMarginPercent !== undefined
        ? input.targetMarginPercent
        : minMargin;
    const shipping = input.shippingAmount ?? 0;
    const base = input.costAmount + shipping;
    const paymentFeePercent = input.paymentFeePercent ?? 3;
    const platformFeePercent = input.platformFeePercent ?? 0;
    const feeRate = (paymentFeePercent + platformFeePercent) / 100;
    const marginRate = target / 100;
    // margin% is (price - fees - base) / price; fees = price * feeRate
    // => price >= base / (1 - marginRate - feeRate)
    const denominator = Math.max(1 - marginRate - feeRate, 0.01);
    let suggestedPrice = Math.ceil((base / denominator) * 100) / 100;
    let feesAmount = 0;
    let marginAmount = 0;
    let marginPercent = 0;

    // Bump by the cent if fee rounding would leave margin under target.
    for (let i = 0; i < 50; i += 1) {
      feesAmount = Math.round(suggestedPrice * feeRate * 100) / 100;
      marginAmount =
        Math.round((suggestedPrice - feesAmount - base) * 100) / 100;
      marginPercent =
        suggestedPrice > 0
          ? Math.round((marginAmount / suggestedPrice) * 10000) / 100
          : 0;
      if (marginPercent + 1e-9 >= target) {
        break;
      }
      suggestedPrice = Math.round((suggestedPrice + 0.01) * 100) / 100;
    }

    return {
      costAmount: input.costAmount,
      shippingAmount: shipping,
      feesAmount,
      suggestedPrice,
      marginPercent,
      marginAmount,
      currency: input.currency,
      meetsMinimumMargin: marginPercent + 1e-9 >= minMargin,
      minimumMarginPercent: minMargin,
    };
  }
}
