# Architecture (MVP)

Modular monolith in one repo and one Cloudflare Pages project. No microservices.

```
Customer ──HTTPS──> Cloudflare Pages (static React build)
                         │ POST /api/bookings
                         ▼
                 Pages Functions (TypeScript)
   size cap → origin check → honeypot → validate → Turnstile → idempotency/duplicate/rate checks
                         │ parameterised SQL
                         ▼
                    Cloudflare D1  (source of truth)
                         ▲
Owner ─ Cloudflare Access ─> /admin/ + /api/admin/*  (JWT re-verified inside the code)
```

## Booking sequence
1. Browser validates (same `shared/validation.ts` as the server) and creates ONE idempotency key per booking attempt.
2. `POST /api/bookings` with the form + Turnstile token.
3. Server re-validates, verifies Turnstile (fails closed), looks up service name/price from `shared/config.ts`
   (browser-supplied prices are ignored), checks idempotency key / duplicate / per-phone daily cap.
4. `INSERT` as `PENDING`. **A reference is returned only after D1 acknowledges the write.**
5. Any failure → error shown, form data kept, "Try again" reuses the same key (retry can't duplicate).
6. Owner sees it in `/admin/`, calls the customer, moves status to CONFIRMED → ASSIGNED → IN_PROGRESS → COMPLETED.

## Data model (`migrations/0001_initial_schema.sql`)
One table, `bookings`: UUID `id`, unique `booking_reference` (GS-yymmdd-XXXXXX) and `idempotency_key`, customer + address
fields, `service_id/name`, `property_type`, `service_area`, `preferred_date` (IST) + `preferred_time_slot`,
`estimated_price` + `price_is_estimate`, `consent_given_at`, `booking_status` (CHECK-constrained), timestamps.
Indexes: phone, date, status, created_at, service, area (+ implicit unique indexes). Future tables (customers, workers,
payments) can reference `bookings.id` without changing it.

## API
| Method & path | Access | Purpose |
|---|---|---|
| `POST /api/bookings` | public | create booking → `201 {bookingReference,status:"PENDING"}`; `200 duplicate:true` on safe retry |
| `GET /api/health` | public | DB liveness (no customer data) |
| `GET /api/admin/stats` | admin | overview counts |
| `GET /api/admin/bookings?q&status&service&area&date&page&pageSize` | admin | search/filter/paginate |
| `GET/PATCH /api/admin/bookings/:id` | admin | detail / status change (validated transitions) |
| `GET /api/admin/export?from&to&status` | admin | CSV (formula-injection safe, max 5000 rows) |

Errors: `{ok:false,error:{code,message,fields?}}` — 400/413/415 bad request, 403 origin/bot, 422 validation, 429 cap, 500/503 server.

## Security design
- Admin protected twice: Cloudflare Access in front **and** every admin function verifies the Access JWT
  (signature, issuer, audience, expiry, email allow-list). If not configured → 503 for everything (fails closed).
- Secrets only in Cloudflare (Turnstile secret, allowed emails). None in the repo or browser bundle.
- Parameterised SQL everywhere; search text is escaped for LIKE; status/date filters validated.
- Honeypot, Turnstile, 8 KB payload cap, same-origin check, per-phone daily cap (5).
- Security headers + CSP in `frontend/public/_headers`; `/admin` is `noindex`; API responses `no-store`.
- Logs never contain names, phones or addresses.
- Not claimed: formal compliance or "fully secure". Have the privacy policy reviewed before wide launch.

## Free-tier notes (verify current limits on Cloudflare's pricing pages before launch)
Pages (static + Functions), D1, Turnstile and Access have free tiers; quotas can change. Monitor usage in the dashboard.
Expect a few hundred bookings/day to be far inside typical free limits; this is a small-volume MVP, not an SLA.

## Growing later
`shared/` + `functions/_lib/` give clean seams for: customer accounts, worker assignment, availability management,
payments, notifications (email/WhatsApp API), reviews. Migrate D1 → Postgres by swapping `functions/_lib/bookings.ts`.
