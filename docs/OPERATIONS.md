# Operations: backups, recovery, monitoring

## Weekly backup (do this every week — set a calendar reminder)
```bash
mkdir -p exports
npx wrangler d1 export goservices-db --remote --output=exports/goservices-$(date +%F).sql
```
Also download the CSV from `/admin/` (Export). Store both in a **private** place (e.g. your Google Drive, not GitHub).
`exports/` and `*.csv` are git-ignored. These files contain customer data — keep them private.

## Restore
- **Recent accident (last 7 days):** D1 Time Travel —
  `npx wrangler d1 time-travel info goservices-db` then `npx wrangler d1 time-travel restore goservices-db --timestamp=<ISO time>`.
  (Check Cloudflare's current docs for retention on the free plan.)
- **From a backup file:** create a new DB (`wrangler d1 create goservices-db-restore`), then
  `npx wrangler d1 execute goservices-db-restore --remote --file=exports/<file>.sql`, point `wrangler.toml` at it, redeploy.

## Monitoring free-tier usage
Cloudflare dashboard → Workers & Pages (requests) and Storage & Databases → D1 (rows read/written, storage). Check weekly during
the soft launch. If you approach limits, tell me before it becomes a problem.

## Daily routine
Open `/admin/` → filter **Pending** → call each customer → mark Confirmed/Cancelled. Booking requests are never auto-confirmed.

## If bookings stop working
1. `https://<site>/api/health` — if `down`, check Cloudflare status and D1 dashboard.
2. Customers see an error and a phone number — they are never told a booking succeeded when it didn't.
3. Cloudflare dashboard → Pages → Functions logs (logs contain no customer details).
