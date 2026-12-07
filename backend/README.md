# Portfolio CMS API + Dropshipping MVP

NestJS + MongoDB headless API for the Quantum Devs portfolio admin/public catalog, plus the **dropshipping MVP** (`/api/dropshipping/*`).

## Setup

1. Copy `.env.example` to `.env` and configure Mongo (`MONGO_DB_*`), `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, and optional `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`.
2. For dropshipping defaults (500 USD budget, CJ mock, marketing mocks) see the `DROPSHIPPING_*` and ads/supplier keys in `.env.example`.
3. `npm install`
4. `npm run start:dev`

Swagger UI: [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

Dropshipping operator guide: [../docs/dropshipping-mvp.md](../docs/dropshipping-mvp.md)

## Scripts

- `npm run start:dev` — watch mode
- `npm run build` — compile
- `npm test` — unit tests
- `npm run test:e2e` — integration tests (uses in-memory MongoDB)
