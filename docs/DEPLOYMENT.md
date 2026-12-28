# Deployment guide (Cloudflare Pages + D1 + Access + Turnstile)

> I could not create your Cloudflare account or deploy for you. Follow these steps yourself, in order.
> Use a **business-owned** GitHub and Cloudflare account (or ensure recovery access), not only a personal login.

## 0. Prerequisites
GitHub account with this repo pushed (new repo or a branch — keep the old site live until the new one is tested).

## 1. Cloudflare account
Sign up free at dash.cloudflare.com. Verify the email.

## 2. Create the D1 database
Install tools locally: `npm install`, then `npx wrangler login`, then:
```bash
npx wrangler d1 create goservices-db
```
Copy the printed `database_id` into **wrangler.toml** (`database_id = "..."`), commit and push.

## 3. Apply migrations to production
```bash
npm run db:migrate:remote
```
Every future schema change = a new `migrations/000N_*.sql`, applied the same way **before** deploying code that needs it.

## 4. Create the Turnstile widget
Dashboard → **Turnstile → Add widget**. Hostname: your `*.pages.dev` hostname. Mode: Managed.
You get a **site key** (public) and **secret key** (private).

## 5. Create the Pages project
Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → pick the repo.
- Framework preset: **None**
- Build command: `npm run build`
- Build output directory: `frontend/dist`
- Root directory: `/`
- Environment variables (Build): `VITE_TURNSTILE_SITE_KEY` = your site key, `VITE_SITE_URL` = your final URL (e.g. `https://goservices.pages.dev`)

Project name `goservices` gives `goservices.pages.dev` if it's free; otherwise choose another free name and set `VITE_SITE_URL` to match.

## 6. Bindings & secrets
`wrangler.toml` declares the `DB` binding. Set the secrets (never commit them):
```bash
npx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name goservices
npx wrangler pages secret put ACCESS_ALLOWED_EMAILS --project-name goservices   # lakshmilavanya292@gmail.com (comma-separate more later)
```
Redeploy after changing secrets.
> Cloudflare note to verify in the dashboard: when a Pages project is configured via `wrangler.toml`, some dashboard
> variable settings become read-only; secrets via the CLI still work.

## 7. First deploy
Push to `main` → Cloudflare builds and deploys. Open `https://<project>.pages.dev/api/health` → `{"ok":true,"database":"up"}`.

## 8. Protect the admin area (Cloudflare Access)
1. Dashboard → **Zero Trust** → create a team name (free plan; Cloudflare may ask for payment details to verify — check what it asks).
2. **Access → Applications → Add → Self-hosted.** Application domain: your Pages hostname, with paths `/admin*` and `/api/admin*`.
3. Policy: **Allow** → Emails → `lakshmilavanya292@gmail.com` (add the GoServices business email later).
4. Copy the application's **Audience (AUD) tag** and your **team domain** (`<team>.cloudflareaccess.com`) into `wrangler.toml`
   (`ACCESS_AUD`, `ACCESS_TEAM_DOMAIN`), commit, push.
5. **Verify:** open `/admin/` in a private window → you must be asked to sign in; with a non-allowed email you must be refused;
   `curl https://<project>.pages.dev/api/admin/bookings` must return 401/403, never data.

**Known uncertainty:** Access on the free `*.pages.dev` production hostname may have limits (it is clearly supported for
preview deployments). The code re-verifies the Access token itself, so admin data stays safe either way — but if Access
can't be attached to your production hostname, you'll get 401 on `/admin/` even for you. In that case tell me and we'll switch
to a fallback (e.g. a custom domain later, or an alternative login).

## 9. Branch safety
GitHub → Settings → Branches → protect `main` (require the CI workflow to pass). Use Pull Requests; Cloudflare gives every PR a
preview URL — test there before merging to production.

## 10. After launch
See `docs/OPERATIONS.md` and `docs/LAUNCH_CHECKLIST.md`.
