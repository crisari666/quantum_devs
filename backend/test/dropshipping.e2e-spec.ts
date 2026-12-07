import { INestApplication } from '@nestjs/common';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApp } from './create-test-app';

describe('Dropshipping MVP (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer;
  let token: string;

  beforeAll(async () => {
    process.env.DROPSHIPPING_BUDGET_TOTAL_USD = '500';
    process.env.DROPSHIPPING_BUDGET_ADS_USD = '200';
    process.env.DROPSHIPPING_BUDGET_SAMPLES_USD = '150';
    process.env.DROPSHIPPING_BUDGET_TOOLS_USD = '150';
    process.env.DROPSHIPPING_MIN_MARGIN_PERCENT = '25';
    process.env.DROPSHIPPING_AUTO_PUBLISH_MAX_PRICE_USD = '0';
    process.env.DROPSHIPPING_AUTO_ADS_MAX_USD = '0';
    delete process.env.CJ_DROPSHIPPING_API_KEY;

    const created = await createE2eApp();
    app = created.app;
    mongo = created.mongo;

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: process.env.ADMIN_SEED_EMAIL,
        password: process.env.ADMIN_SEED_PASSWORD,
      })
      .expect(201);
    token = login.body.accessToken as string;
  }, 120_000);

  afterAll(async () => {
    await app.close();
    await mongo.stop();
  });

  it('returns health with 500 USD budget and mock suppliers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dropshipping/health')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(res.body.budget.totalCapUsd).toBe(500);
    expect(res.body.suppliers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'cj', searchable: true }),
        expect.objectContaining({ id: 'aliexpress', searchable: false }),
      ]),
    );
    expect(res.body.marketing).toHaveLength(3);
  });

  it('searches CJ mock catalog and store', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dropshipping/search')
      .query({ q: 'earbuds', source: 'cj', currency: 'USD' })
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].source).toBe('cj');
  });

  it('researches, drafts listing, queues publish approval, then publishes', async () => {
    const researched = await request(app.getHttpServer())
      .post('/api/dropshipping/sourcing/research')
      .set('Authorization', `Bearer ${token}`)
      .send({ supplier: 'cj', externalId: 'cj-mock-1001' })
      .expect(201);

    const candidateId = researched.body._id as string;

    const draft = await request(app.getHttpServer())
      .post(`/api/dropshipping/candidates/${candidateId}/draft-listing`)
      .set('Authorization', `Bearer ${token}`)
      .send({ locale: 'es' })
      .expect(201);

    expect(draft.body.meetsMinimumMargin).toBe(true);
    expect(draft.body.marketingCopy).toMatch(/Descubre/);

    const publishReq = await request(app.getHttpServer())
      .post(`/api/dropshipping/listings/${draft.body._id}/request-publish`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    expect(publishReq.body.mode).toBe('approval_required');
    const approvalId = publishReq.body.approvalId as string;

    const decided = await request(app.getHttpServer())
      .post(`/api/dropshipping/approvals/${approvalId}/decide`)
      .set('Authorization', `Bearer ${token}`)
      .send({ decision: 'approved', decidedBy: 'ari' })
      .expect(201);

    expect(decided.body.effect).toBe('published');

    const store = await request(app.getHttpServer())
      .get('/api/dropshipping/store/products')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(store.body.length).toBeGreaterThan(0);
  });

  it('queues ads spend for approval and records budget on approve', async () => {
    const propose = await request(app.getHttpServer())
      .post('/api/dropshipping/marketing/campaigns')
      .set('Authorization', `Bearer ${token}`)
      .send({
        platform: 'meta',
        name: 'Earbuds launch',
        dailyBudgetUsd: 25,
        headline: 'Wireless earbuds',
        body: 'Ship worldwide',
      })
      .expect(201);

    expect(propose.body.mode).toBe('approval_required');

    const decided = await request(app.getHttpServer())
      .post(`/api/dropshipping/approvals/${propose.body.approvalId}/decide`)
      .set('Authorization', `Bearer ${token}`)
      .send({ decision: 'approved', decidedBy: 'ari' })
      .expect(201);

    expect(decided.body.effect).toBe('ads_spent');

    const budget = await request(app.getHttpServer())
      .get('/api/dropshipping/budget')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(budget.body.spent.ads).toBe(25);
  });

  it('rejects unauthenticated access', async () => {
    await request(app.getHttpServer())
      .get('/api/dropshipping/search')
      .query({ q: 'x' })
      .expect(401);
  });
});
