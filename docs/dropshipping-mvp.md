# Dropshipping MVP — arranque

Sistema multiagente ligero (servicios Nest + panel React) para sourcing, listados, buscador, aprobaciones y marketing simulados. Tienda **propia** (no Shopify). Mercado **global**.

## Requisitos

- Node 20+
- MongoDB local (o Atlas) para desarrollo
- Credenciales admin CMS (seed vía env)

## Variables de entorno

Copia `backend/.env.example` → `backend/.env`. Claves relevantes:

| Variable | Default | Rol |
|----------|---------|-----|
| `DROPSHIPPING_BUDGET_TOTAL_USD` | `500` | Tope total de arranque |
| `DROPSHIPPING_BUDGET_ADS_USD` | `200` | Tope ads |
| `DROPSHIPPING_BUDGET_SAMPLES_USD` | `150` | Compras/muestras |
| `DROPSHIPPING_BUDGET_TOOLS_USD` | `150` | Herramientas |
| `DROPSHIPPING_MIN_MARGIN_PERCENT` | `25` | Margen mínimo sugerido |
| `DROPSHIPPING_AUTO_PUBLISH_MAX_PRICE_USD` | `0` | `0` = siempre aprobación para publicar |
| `DROPSHIPPING_AUTO_ADS_MAX_USD` | `0` | `0` = siempre aprobación para gastar ads |
| `CJ_DROPSHIPPING_API_KEY` | vacío | Sin key → catálogo **mock** CJ |
| `META_ADS_*` / `GOOGLE_ADS_*` / `TIKTOK_ADS_*` | vacío | Sin keys → adaptadores **mock** |

**No commits de secretos.** Solo env / secret manager.

## Backend

```bash
cd backend
cp .env.example .env   # si aún no existe
npm install            # o yarn
npm run start:dev
```

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs` (tag **dropshipping**)
- Login: `POST /api/auth/login` con `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`

### Endpoints principales

- `GET /api/dropshipping/search?q=&source=all|cj|store|…`
- `POST /api/dropshipping/sourcing/research`
- `POST /api/dropshipping/candidates/:id/draft-listing`
- `POST /api/dropshipping/listings/:id/request-publish`
- `POST /api/dropshipping/purchases/request`
- `GET /api/dropshipping/approvals`
- `POST /api/dropshipping/approvals/:id/decide`
- `GET /api/dropshipping/budget`
- `POST /api/dropshipping/marketing/campaigns`
- `GET /api/dropshipping/store/products`

Todos requieren JWT admin.

## Frontend (panel)

```bash
cd admin
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:3000/api
npm install
npm run dev
```

Abre `http://localhost:5173/login` → tras login, **Dropshipping**:

1. Buscar en CJ (mock) → Investigar  
2. Redactar ficha (precio + copy automático)  
3. Solicitar publicación → aparece en **Aprobaciones**  
4. Aprobar → producto en tienda propia  
5. Marketing: proponer campaña → aprobación de gasto  

## Tests

```bash
cd backend
npm test -- --testPathPatterns=dropshipping
npm run test:e2e -- --testPathPatterns=dropshipping
```

## Autonomía mixta

| Automático | Requiere humano |
|------------|-----------------|
| Buscar / investigar | Compra a proveedor |
| Redactar ficha y precio | Gasto ads (si &gt; `AUTO_ADS_MAX`) |
| Copy de campaña (borrador) | Publicar (si precio &gt; `AUTO_PUBLISH_MAX`) |

## Qué falta (post-MVP)

- Cliente HTTP real CJ / AliExpress / Alibaba  
- Ads live (Meta/Google/TikTok)  
- Pedidos de clientes + fulfillment + tracking  
- Impuestos/aduanas por jurisdicción  
- Orquestación LLM multiagente completa  
