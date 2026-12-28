# GoServices Platform

Home-cleaning website + booking API + private admin dashboard for **GoServices, Bengaluru**.
Free-tier stack: **React + TypeScript + Vite + Tailwind** → **Cloudflare Pages** (hosting) →
**Pages Functions** (API) → **Cloudflare D1** (SQL database), admin protected by **Cloudflare Access**,
bot protection by **Cloudflare Turnstile**.

```
frontend/      React site (/), privacy page (/privacy/) and admin dashboard (/admin/)
functions/     API (Cloudflare Pages Functions): /api/bookings, /api/health, /api/admin/*
shared/        Services, prices, slots, areas + validation — used by BOTH site and API
migrations/    D1 SQL migrations
tests/         Vitest suite (47 tests)
docs/          Architecture, deployment, operations, launch checklist, content review
```

## Quick start (local)
```bash
npm install
cp .dev.vars.example .dev.vars          # local-only: skips Turnstile, bypasses Access
npm run build
npm run db:migrate:local                # creates the local D1 database
npm run dev:api                         # http://localhost:8788  (site + API + admin)
```
Frontend-only hot reload: `npm run dev:frontend` (proxies /api to :8788).
Run checks: `npm run typecheck && npm test`.

## Where to change things
| Change | File |
|---|---|
| Prices, service names, areas, time slots | `shared/config.ts` (single source of truth) |
| Service photos/descriptions, FAQ, copy | `frontend/src/data/content.ts` |
| Phone / address | `shared/config.ts` → `BUSINESS` |
| Database structure | add `migrations/0002_*.sql` (never edit applied files) |

Go-live: follow **docs/DEPLOYMENT.md**, then **docs/LAUNCH_CHECKLIST.md**.
