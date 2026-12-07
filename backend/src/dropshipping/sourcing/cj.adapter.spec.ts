import { ConfigService } from '@nestjs/config';
import { CjDropshippingAdapter } from './cj.adapter';

describe('CjDropshippingAdapter', () => {
  it('uses mock catalog when API key is missing', async () => {
    const config = {
      get: () => undefined,
    } as unknown as ConfigService;
    const adapter = new CjDropshippingAdapter(config);
    expect(adapter.isConfigured()).toBe(false);
    const hits = await adapter.search({ q: 'lamp', currency: 'EUR' });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].supplier).toBe('cj');
    expect(hits[0].cost.currency).toBe('EUR');
  });
});
