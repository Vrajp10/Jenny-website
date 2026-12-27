# Changelog

All notable changes to the **Jenny Digital Studio** website are documented here.

## [0.2.0] — Phase 2 (Enquiry Backend & Email)

### Added
- Installed pinned packages: `@supabase/supabase-js`, `resend`, and `zod`.
- Supabase migrations: `initial_schema`, `optimize_rls_policies`, and `enquiry_rate_limit_rpc`.
- RLS-protected database tables: `profiles`, `enquiries`, `booked_dates`, `gallery_photos`, `blog_posts` (seeded with 3 original posts), `client_galleries`, `client_gallery_photos`, `client_gallery_selections`, and `private.enquiry_rate_limits`.
- Storage buckets: `public-gallery` (public) and `client-galleries` (private), both limited to 15 MB images with RLS policies.
- Generated TypeScript database types in `src/lib/supabase/database.types.ts`.
- Server-only helpers: `src/lib/supabase/admin.ts`, `src/lib/enquiry/validation.ts`, `src/lib/enquiry/rate-limit.ts`, and `src/lib/enquiry/email.ts`.
- `POST /api/enquiry` endpoint with Zod validation, honeypot spam protection, submit-time check, salted SHA-256 IP rate limiting, save-first persistence, and Resend studio + optional customer confirmation emails.
- Upgraded `EnquiryForm` with optional email field, inline errors/loading states, reference ID confirmation card, and hybrid WhatsApp buttons.
- Project documentation: `ARCHITECTURE.md`, `DEPLOYMENT.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, and `supabase/README.md`.

### Verified
- `npm run lint` and `npx tsc --noEmit` pass with zero errors.
- `npm run build` succeeds (17 routes including `ƒ /api/enquiry`).
- Live end-to-end tests verified `400` validation errors, `200` honeypot drop, `400` bot-speed block, `201` Supabase save, and email-failure resilience.

---

## [0.1.0] — Phase 1 (Next.js Migration, Design & SEO)

### Added
- Migrated static HTML/CSS/JS site to **Next.js 16 (App Router, Turbopack)**, **React 19**, **TypeScript**, and **Tailwind CSS 4**.
- Brand palette (white `#FFFFFF`, deep navy `#0B1F3A`, logo blues `#0852a0` and `#0a9bdc`) with **Bricolage Grotesque** headings and **Source Sans 3** body text.
- Shared `Header`, `Footer`, `WhatsAppButton` (`919825741686`), `PhotoPlaceholder`, and `GalleryShowcase` components.
- Masonry work-samples gallery preserving portrait & landscape aspect ratios, category filters, and lightbox with touch swipe, prev/next buttons, and keyboard navigation.
- Routes: `/`, `/about`, `/services` (6 services with photo placeholders), `/gallery`, `/blog`, `/booking`, `/contact`, `/privacy` (updated draft for studio approval), and `/terms` (draft).
- Login/Sign-up pop-up modal (`AuthModal`) and dedicated `/login` and `/signup` pages (`noindex`, UI preview with Google + Email OTP options ahead of Phase 3 wiring).
- Permanent `308` redirects from all 9 legacy `.html` URLs in `next.config.ts`.
- Per-page Metadata API titles/descriptions, generated `/opengraph-image`, `/sitemap.xml`, `/robots.txt`, and `PhotographyBusiness` (`LocalBusiness`) JSON-LD.
- `.gitignore` and `.env.example`.

### Removed
- Endless hero gradient shift and WhatsApp pulse animations.
- Legacy root `.html`, `style.css`, `script.js`, and `images/` files (logo moved to `public/images/logo.png`).
