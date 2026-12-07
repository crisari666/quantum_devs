import { ConfigService } from '@nestjs/config';
import { BudgetService } from './budget.service';

describe('BudgetService', () => {
  it('defaults total cap to 500 USD from env fallback', () => {
    const config = { get: () => undefined } as unknown as ConfigService;
    const ledgerModel = {
      find: () => ({ exec: async () => [] }),
      create: async (doc: unknown) => doc,
    };
    const service = new BudgetService(config, ledgerModel as never);
    service.onModuleInit();
    expect(service['totalCapUsd']).toBe(500);
    expect(service['caps'].ads).toBe(200);
  });
});
