# Launch acceptance checklist (tick only after you have actually done it)

## Setup
- [ ] D1 created, `database_id` in wrangler.toml, migration applied remotely
- [ ] Turnstile widget created; site key in Pages build vars; secret set as Pages secret
- [ ] `ACCESS_ALLOWED_EMAILS`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` configured
- [ ] `/api/health` returns database up on the live URL
- [ ] `VITE_SITE_URL` matches the real URL (canonical, sitemap, robots)

## End-to-end on the LIVE site
- [ ] Submit a real test booking from an Android phone → reference shown
- [ ] Same booking visible in `/admin/` (and its phone/address are right)
- [ ] Status change works (Pending → Confirmed); CSV export opens in Excel
- [ ] Double-tap Submit → only one booking
- [ ] Turn off Wi-Fi mid-submit → error shown, form data kept, "Try again" works
- [ ] Wrong phone number / missing fields → clear messages
- [ ] Private window: `/admin/` asks for login; `/api/admin/bookings` returns 401/403
- [ ] A non-allowed email is refused
- [ ] Mobile (Android + iPhone size), tablet, desktop: no horizontal scroll, menu works, booking works
- [ ] Privacy Policy opened and reviewed by you (fill in the date/retention placeholders)

## Content (see docs/CONTENT_REVIEW.md)
- [ ] Prices and "estimated" labels approved
- [ ] Service "what's included" lists approved
- [ ] No claim on the site that you can't back up

## Operations
- [ ] First weekly backup taken and restore steps read
- [ ] GitHub `main` protected; business-owned accounts / recovery access confirmed
- [ ] Soft launch to a few real customers before any advertising
