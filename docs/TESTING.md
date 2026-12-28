# Testing & Verification Checklist

Verification steps and commands for each phase of **Jenny Digital Studio**.

---

## Automated Quality Checks

Run before every commit or deployment:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

All three must exit with code `0`.

---

## Phase 1 Checks (Completed)

- [x] Every route returns `200`: `/`, `/about`, `/services`, `/gallery`, `/blog`, `/booking`, `/contact`, `/privacy`, `/terms`, `/login`, `/signup`
- [x] SEO endpoints return `200`: `/sitemap.xml` (XML), `/robots.txt` (text), `/opengraph-image` (PNG), `/images/logo.png` (PNG)
- [x] All 9 legacy `.html` URLs return permanent `308` redirects to their App Router routes
- [x] Home page contains `PhotographyBusiness` JSON-LD, `wa.me/919825741686`, `opengraph-image`, and **Send an enquiry** CTA
- [x] Gallery filters (`All`, `Wedding`, `Family`, `Event`) preserve portrait & landscape shapes
- [x] Lightbox supports click/tap open, prev/next buttons, touch swipe, `←` / `→` / `Escape` keyboard controls, and focus return
- [x] No endless hero gradient or WhatsApp pulse animations; `prefers-reduced-motion` respected
- [x] Login/Sign-up modal has dedicated header row (close button never overlaps tabs) and standalone `/login` + `/signup` pages match visually

---

## Phase 2 Checks (Completed)

- [x] Invalid input (`name` too short, bad `mobile`, bad `email`) returns `400` with `fieldErrors`
- [x] Honeypot field populated returns `200` fake-success without inserting to Supabase or emailing
- [x] Instant submission (`< 2s`) returns `400`
- [x] Valid submission returns `201`, inserts into `public.enquiries` with `status = 'new'`
- [x] When Resend rejects/fails, the enquiry **remains saved** and records `email_error` + returns `emailWarning: true`
- [x] Rate limiter RPC (`public.check_enquiry_rate_limit`) is revoked from `PUBLIC`, `anon`, and `authenticated`
- [x] Clean up any automated test rows from `public.enquiries` and `private.enquiry_rate_limits`

---

## Phase 3 Checks (To Run When Built)

- [ ] Email OTP sends a numeric code (`{{ .Token }}`), **not** a magic link
- [ ] Resend-code cooldown timer prevents rapid re-sends
- [ ] Wrong OTP code and expired OTP code display clear error messages
- [ ] Google OAuth login completes round-trip through Supabase callback
- [ ] Logout clears session cookies and redirects safely
- [ ] A `customer` account cannot open `/admin` or call admin API routes (returns `401`/`403` from server)
- [ ] An `admin` can update enquiry status (`new` → `quoted` → `booked` → `closed`), manage gallery photos, manage blog posts, and add/remove booked dates
- [ ] Public enquiry date picker shows booked dates as unavailable with **zero customer details** exposed in network responses or HTML

---

## Phase 4 Checks (To Run When Built)

- [ ] Admin can create a private gallery, assign `customer_email`, and upload photos to `client-galleries/<gallery_id>/...`
- [ ] Photos in `client-galleries` are **not** publicly reachable via unsigned URLs
- [ ] Assigned customer can log in, view photos via expiring signed URLs, select album photos, and submit selection
- [ ] Studio receives selection email via Resend
- [x] **Cross-customer isolation test:** Customer A **cannot** view, list, generate signed URLs for, or submit selections on Customer B's gallery (verified live against Supabase RLS and Storage policies)
