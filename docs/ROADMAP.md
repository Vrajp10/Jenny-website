# Project Roadmap

Tracking progress across the four planned phases for **Jenny Digital Studio**.

---

## Phase 1 — Next.js Migration, Design & SEO ✅

- [x] Migrate static HTML/CSS/JS to Next.js 16 (App Router), TypeScript, and Tailwind CSS 4
- [x] Navy `#0B1F3A`, white `#FFFFFF`, logo blues `#0852a0` / `#0a9bdc`
- [x] Fonts: Bricolage Grotesque (headings) and Source Sans 3 (body)
- [x] Preserve all studio content, Raopura address, phone (`98257 41686`), working hours, Instagram, Maps, and WhatsApp (`919825741686`)
- [x] Remove endless gradient shift and WhatsApp pulse animations
- [x] Shared `Header`, `Footer`, and `WhatsAppButton` components; good contrast, visible focus states, reduced motion
- [x] Large hero placeholder with clear **Send an enquiry** CTA
- [x] Masonry gallery preserving portrait & landscape shapes, category filters, lightbox with swipe + prev/next + keyboard
- [x] Photo placeholders for all 6 services
- [x] Permanent `308` redirects from all legacy `.html` URLs
- [x] Per-page metadata, generated Open Graph share image, `sitemap.xml`, `robots.txt`, and `LocalBusiness` JSON-LD
- [x] Updated draft Privacy Policy & Terms pages
- [x] Login/Sign-up pop-up modal + `/login` and `/signup` pages (UI preview with Google & Email OTP)
- [x] `.env.example` and documentation files

---

## Phase 2 — Enquiries, Supabase & Resend ✅

- [x] Apply RLS-protected Supabase schema & storage buckets
- [x] Server-side Zod validation (`POST /api/enquiry`)
- [x] Optional customer email + confirmation email via Resend
- [x] Save enquiry to Supabase first — never lose an enquiry if email fails
- [x] Keep **Send on WhatsApp** as second option + **Continue on WhatsApp** with reference ID after saving
- [x] Honeypot trap, minimum submit-time check, and hashed IP rate limiting
- [x] Verify end-to-end against live Supabase + Resend
- [ ] **Owner action:** Verify custom domain in [resend.com/domains](https://resend.com/domains) and update `RESEND_FROM_EMAIL` so emails deliver to any inbox (including `vraj279527@gmail.com` and customers)

---

## Phase 3 — Auth, Admin Panel & Booked Dates ⏭️ Next

- [ ] Install `@supabase/ssr` (pinned version) and configure server/browser/middleware clients
- [ ] Wire passwordless Email OTP login sending `{{ .Token }}` via Resend SMTP
- [ ] Wire Google OAuth (`/auth/callback`)
- [ ] Add resend-code cooldown, wrong-code and expired-code messages, and logout
- [ ] Enforce `admin` vs `customer` roles on the server (`public.profiles.role`)
- [ ] Build `/admin` panel:
  - Enquiries (`new`, `quoted`, `booked`, `closed`, notes, quick-book date)
  - Public portfolio gallery manager (`public-gallery` bucket upload/publish/delete)
  - Blog post manager (`public.blog_posts`)
  - Booked dates manager (`public.booked_dates`)
- [ ] Connect public enquiry date picker to `public.get_booked_dates()` (dates only — zero customer details)
- [ ] Verify role isolation and booked-date privacy

---

## Phase 4 — Private Client Galleries ⏳ Planned

- [ ] Admin gallery creation assigned to `customer_email`
- [ ] Upload client photos to private `client-galleries` bucket (`<gallery_id>/...`)
- [ ] Customer login dashboard showing only assigned galleries
- [ ] Serve private photos strictly via expiring signed URLs
- [ ] Album photo selection UI + submit selection (locks selection & sends studio email via Resend)
- [ ] Run cross-customer isolation test (Customer A cannot access Customer B's gallery)

---

## Optional Future Enhancements

- Official **WhatsApp Business Cloud API** automated notifications (requires Meta Business verification & approved templates)
- **Cloudflare Turnstile** CAPTCHA on `/contact` alongside honeypot + rate limiting
- Server-side **OpenAI API** studio Q&A assistant grounded strictly in `src/lib/site.ts` and `src/lib/services.ts`
- Real photography upload & WebP optimization replacing all Phase 1 placeholders
