import {
  BadRequestException,
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SpendCategory } from '../common/types';
import {
  BudgetLedger,
  BudgetLedgerDocument,
} from './schemas/budget-ledger.schema';

export interface BudgetSnapshot {
  totalCapUsd: number;
  caps: Record<SpendCategory, number>;
  spent: Record<SpendCategory, number>;
  spentTotalUsd: number;
  remainingTotalUsd: number;
  remainingByCategory: Record<SpendCategory, number>;
}

@Injectable()
export class BudgetService implements OnModuleInit {
  private totalCapUsd = 500;
  private caps: Record<SpendCategory, number> = {
    ads: 200,
    samples: 150,
    tools: 150,
  };

  constructor(
    private readonly config: ConfigService,
    @InjectModel(BudgetLedger.name)
    private readonly ledgerModel: Model<BudgetLedgerDocument>,
  ) {}

  onModuleInit(): void {
    this.reloadFromEnv();
  }

  reloadFromEnv(): void {
    this.totalCapUsd = this.readNumber(
      'DROPSHIPPING_BUDGET_TOTAL_USD',
      500,
    );
    this.caps = {
      ads: this.readNumber('DROPSHIPPING_BUDGET_ADS_USD', 200),
      samples: this.readNumber('DROPSHIPPING_BUDGET_SAMPLES_USD', 150),
      tools: this.readNumber('DROPSHIPPING_BUDGET_TOOLS_USD', 150),
    };
  }

  private readNumber(key: string, fallback: number): number {
    const raw = this.config.get<string>(key);
    if (raw === undefined || raw === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  async getSnapshot(): Promise<BudgetSnapshot> {
    const entries = await this.ledgerModel.find().exec();
    const spent: Record<SpendCategory, number> = {
      ads: 0,
      samples: 0,
      tools: 0,
    };
    for (const e of entries) {
      spent[e.category] += e.amountUsd;
    }
    const spentTotalUsd = spent.ads + spent.samples + spent.tools;
    return {
      totalCapUsd: this.totalCapUsd,
      caps: { ...this.caps },
      spent,
      spentTotalUsd,
      remainingTotalUsd: Math.max(0, this.totalCapUsd - spentTotalUsd),
      remainingByCategory: {
        ads: Math.max(0, this.caps.ads - spent.ads),
        samples: Math.max(0, this.caps.samples - spent.samples),
        tools: Math.max(0, this.caps.tools - spent.tools),
      },
    };
  }

  async assertCanSpend(
    category: SpendCategory,
    amountUsd: number,
  ): Promise<void> {
    if (amountUsd <= 0) {
      throw new BadRequestException('Spend amount must be positive');
    }
    const snap = await this.getSnapshot();
    if (amountUsd > snap.remainingByCategory[category]) {
      throw new BadRequestException(
        `Insufficient ${category} budget: need ${amountUsd}, remaining ${snap.remainingByCategory[category]}`,
      );
    }
    if (amountUsd > snap.remainingTotalUsd) {
      throw new BadRequestException(
        `Insufficient total budget: need ${amountUsd}, remaining ${snap.remainingTotalUsd}`,
      );
    }
  }

  async recordSpend(
    category: SpendCategory,
    amountUsd: number,
    note: string,
    referenceId?: string,
  ): Promise<BudgetLedgerDocument> {
    await this.assertCanSpend(category, amountUsd);
    return this.ledgerModel.create({
      category,
      amountUsd,
      note,
      referenceId,
    });
  }

  updateCaps(partial: {
    totalCapUsd?: number;
    ads?: number;
    samples?: number;
    tools?: number;
  }): BudgetSnapshot {
    if (partial.totalCapUsd !== undefined) {
      this.totalCapUsd = partial.totalCapUsd;
    }
    if (partial.ads !== undefined) this.caps.ads = partial.ads;
    if (partial.samples !== undefined) this.caps.samples = partial.samples;
    if (partial.tools !== undefined) this.caps.tools = partial.tools;
    return {
      totalCapUsd: this.totalCapUsd,
      caps: { ...this.caps },
      spent: { ads: 0, samples: 0, tools: 0 },
      spentTotalUsd: 0,
      remainingTotalUsd: this.totalCapUsd,
      remainingByCategory: { ...this.caps },
    };
  }

  getAutoPublishMaxPriceUsd(): number {
    return this.readNumber('DROPSHIPPING_AUTO_PUBLISH_MAX_PRICE_USD', 0);
  }

  getAutoAdsMaxUsd(): number {
    return this.readNumber('DROPSHIPPING_AUTO_ADS_MAX_USD', 0);
  }
}
