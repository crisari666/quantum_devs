import { ConfigService } from '@nestjs/config';
import { PricingService } from './pricing.service';

describe('PricingService', () => {
  function makeService(env: Record<string, string | undefined> = {}) {
    const config = {
      get: (key: string) => env[key],
    } as ConfigService;
    return new PricingService(config);
  }

  it('uses 25% default minimum margin', () => {
    const service = makeService({});
    expect(service.getMinimumMarginPercent()).toBe(25);
  });

  it('suggests a price that meets the minimum margin after fees', () => {
    const service = makeService({ DROPSHIPPING_MIN_MARGIN_PERCENT: '30' });
    const result = service.suggest({
      costAmount: 10,
      shippingAmount: 2,
      currency: 'USD',
    });
    expect(result.suggestedPrice).toBeGreaterThan(12);
    expect(result.meetsMinimumMargin).toBe(true);
    expect(result.minimumMarginPercent).toBe(30);
    expect(result.marginPercent).toBeGreaterThanOrEqual(29);
  });

  it('flags listings below requested target margin when forced low', () => {
    const service = makeService({ DROPSHIPPING_MIN_MARGIN_PERCENT: '40' });
    const result = service.suggest({
      costAmount: 10,
      shippingAmount: 0,
      currency: 'USD',
      targetMarginPercent: 5,
    });
    expect(result.meetsMinimumMargin).toBe(false);
  });
});
