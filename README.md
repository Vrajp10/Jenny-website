# Jenny Digital Studio

Website and studio platform for **Jenny Digital Studio**, a photography and videography studio in Raopura, Vadodara.

Built with **Next.js (App Router, Turbopack)**, **TypeScript**, **Tailwind CSS**, **Supabase** (Postgres, Auth, Storage), and **Resend** (transactional email). Deployment target: **Vercel**.

## Documentation

| File | Contents |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System diagrams, enquiry API flow, and planned Phase 3–4 flows |
| [docs/DATABASE.md](docs/DATABASE.md) | ER diagram, table columns, RLS access matrix, RPCs, and storage buckets |
| [docs/API.md](docs/API.md) | Full `POST /api/enquiry` contract, validation rules, and planned endpoints |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Step-by-step setup for Supabase, Resend verification, Google OAuth, and Vercel |
| [docs/SECURITY.md](docs/SECURITY.md) | RLS rules, secret boundaries, key rotation, and security test checklist |
| [docs/TESTING.md](docs/TESTING.md) | Lint/typecheck/build commands and Phase 1–4 verification checklists |
| [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) | Studio owner guide for photos, hours, address, legal drafts, and admin promotion |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Detailed task checklist across Phases 1–4 and optional future features |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | Local workflow, checks, conventions, and replacing placeholders |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Release log across Phase 1 and Phase 2 |
| [supabase/README.md](supabase/README.md) | Applied schema snapshots, tables, storage buckets, and admin role SQL |

---

## Status & Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| **Phase 1** | Next.js App Router migration, responsive navy/blue design, Bricolage Grotesque & Source Sans 3 typography, shared header/footer/WhatsApp button, masonry gallery with filters & swipe/keyboard lightbox, photo placeholders, legacy `.html` redirects, SEO metadata, generated Open Graph image, `sitemap.xml`, `robots.txt`, `PhotographyBusiness` JSON-LD, Login/Sign-up modal & pages (UI preview) | Done |
| **Phase 2** | Server-validated enquiry API (`POST /api/enquiry`), Zod validation, honeypot & submit-time spam protection, salted IP rate limiting in Supabase, save-first persistence (`public.enquiries`), Resend studio notification + optional customer confirmation email, email-failure fallback, hybrid WhatsApp button with reference ID | Done |
| **Phase 3** | Passwordless email OTP login (`{{ .Token }}` via Resend SMTP) + Google OAuth, resend-code cooldown, wrong/expired code states, logout, role-protected admin panel (enquiries, gallery photos, blog posts, booked dates), public booked-date picker (dates only, no customer details) | Done |
| **Phase 4** | Private client galleries (`client-galleries` bucket + expiring signed URLs), customer album photo selection & submission, studio email notification, verified cross-customer RLS isolation | Done |

---

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling:** Tailwind CSS 4, `next/font/google` (`Bricolage Grotesque` + `Source Sans 3`)
- **Icons:** `lucide-react`
- **Validation:** `zod`
- **Database, Auth & Storage:** Supabase (`@supabase/supabase-js`, Postgres 17, Row Level Security)
- **Email:** Resend (`resend`)
- **Hosting:** Vercel

---

## Routes & Legacy Redirects

### App Routes

| Route | Purpose |
| --- | --- |
| `/` | Home — hero placeholder, "Send an enquiry" CTA, featured services, studio rating note |
| `/about` | About the studio & working hours |
| `/services` | All 6 photography/videography services with photo placeholders |
| `/gallery` | Masonry work samples (preserves portrait & landscape ratios), category filters, lightbox with swipe/keyboard controls |
| `/blog` | Photography tips & guides |
| `/booking` | 6-step booking process |
| `/contact` | Address, phone, Google Maps, Instagram, and enquiry form (Supabase + Resend + WhatsApp) |
| `/login` | Log in page (`noindex`, UI preview until Phase 3) |
| `/signup` | Sign up page (`noindex`, UI preview until Phase 3) |
| `/privacy` | Privacy policy (**draft for studio approval**) |
| `/terms` | Terms and conditions (**draft for studio approval**) |
| `/api/enquiry` | `POST` — validated, rate-limited enquiry endpoint |
| `/opengraph-image` | Generated 1200×630 social share image |
| `/sitemap.xml` | Dynamic XML sitemap |
| `/robots.txt` | Robots directives |

### Permanent `.html` Redirects (`308`)

Configured in `next.config.ts`:

- `/index.html` → `/`
- `/about.html` → `/about`
- `/services.html` → `/services`
- `/gallery.html` → `/gallery`
- `/blog.html` → `/blog`
- `/booking.html` → `/booking`
- `/contact.html` → `/contact`
- `/privacy.html` → `/privacy`
- `/terms.html` → `/terms`

---

## Project Structure

```text
├── docs/                            # Project documentation (architecture, DB, API, guides)
├── public/
│   └── images/logo.png              # Studio logo
├── supabase/
│   ├── README.md                    # Database schema summary & admin promotion SQL
│   └── schema/                      # Reproducible SQL schema snapshots
├── src/
│   ├── app/
│   │   ├── api/enquiry/route.ts     # Phase 2 enquiry API
│   │   ├── about/ booking/ blog/ contact/ gallery/ login/ privacy/ services/ signup/ terms/
│   │   ├── globals.css              # Design tokens, focus states, reduced motion
│   │   ├── layout.tsx               # Fonts, metadata, JSON-LD, Header, Footer, WhatsApp
│   │   ├── opengraph-image.tsx      # Generated social share image
│   │   ├── page.tsx                 # Home page
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/
│   │   ├── AuthForm.tsx             # Shared Login/Sign-up form (Google + Email OTP UI)
│   │   ├── AuthModal.tsx            # Accessible Login/Sign-up pop-up dialog
│   │   ├── EnquiryForm.tsx          # Contact enquiry form with WhatsApp hybrid option
│   │   ├── Footer.tsx
│   │   ├── GalleryShowcase.tsx      # Masonry grid + category filters + lightbox
│   │   ├── Header.tsx
│   │   ├── LocalBusinessJsonLd.tsx  # PhotographyBusiness structured data
│   │   ├── PhotoPlaceholder.tsx     # Viewfinder-style placeholders for missing photos
│   │   └── WhatsAppButton.tsx       # Fixed WhatsApp button (919825741686)
│   └── lib/
│       ├── blog.ts
│       ├── enquiry/
│       │   ├── email.ts             # HTML-escaped Resend email sender
│       │   ├── rate-limit.ts        # Salted SHA-256 IP rate limiter via Supabase RPC
│       │   └── validation.ts        # Zod enquiry schema (IST dates, 10-digit Indian mobile)
│       ├── gallery.ts
│       ├── services.ts
│       ├── site.ts                  # Single source of truth for address, phone, hours, links
│       └── supabase/
│           ├── admin.ts             # Server-only Supabase admin client
│           └── database.types.ts    # Generated TypeScript database types
├── .env.example                     # Safe environment variable template (no secrets)
├── next.config.ts                   # Image formats & 308 legacy redirects
└── README.md
```

---

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values (never commit `.env` or `.env.local`):

```bash
cp .env.example .env.local
```

> **Note:** In Next.js, `.env.local` takes priority over `.env`. Keep real local secrets in `.env.local` and restart `npm run dev` whenever you edit environment files.

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Lint, typecheck & production build

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run start
```

---

## Environment Variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site URL (`http://localhost:3000` locally, live domain on Vercel) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase publishable (`sb_publishable_...`) or legacy anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Secret Supabase key used in server API routes (`POST /api/enquiry`) |
| `SUPABASE_DB_PASSWORD` | **Server / CLI only** | Database password for direct DB/CLI workflows (not used by the Next.js app) |
| `RESEND_API_KEY` | **Server only** | Resend API key for transactional emails |
| `RESEND_FROM_EMAIL` | **Server only** | Verified sender address, e.g. `Jenny Digital Studio <hello@yourdomain.com>` |
| `STUDIO_NOTIFICATION_EMAIL` | **Server only** | Studio inbox receiving new enquiry and album-selection emails |
| `ADMIN_EMAILS` | **Server only** | Comma-separated verified emails automatically granted `admin` role on sign-in |

Never prefix secret keys with `NEXT_PUBLIC_` and never commit them to Git.

---

## Replacing Placeholder Photos

- **Logo:** `public/images/logo.png`
- **Hero photo:** Replace `<PhotoPlaceholder />` in `src/app/page.tsx` with `<Image src="/images/hero.jpg" ... />` (recommended `1600×1000 px`).
- **Services:** Set `imageSrc` on each entry in `src/lib/services.ts`.
- **Portfolio gallery:** Set `src`, `aspectWidth`, `aspectHeight`, and `orientation` in `src/lib/gallery.ts` (Phase 3 will manage these directly in the admin panel via Supabase Storage).

---

## Supabase Setup

Detailed table/bucket notes and the admin promotion query live in [`supabase/README.md`](supabase/README.md).

### Summary of What's Configured
- **Migrations applied:** `initial_schema`, `optimize_rls_policies`, `enquiry_rate_limit_rpc`
- **Tables (all RLS enabled):** `profiles`, `enquiries`, `booked_dates`, `gallery_photos`, `blog_posts` (3 original posts seeded), `client_galleries`, `client_gallery_photos`, `client_gallery_selections`, and `private.enquiry_rate_limits`
- **Public RPC (dates only, no customer details):** `public.get_booked_dates(from_date, to_date)`
- **Server-only RPC (`service_role` only):** `public.check_enquiry_rate_limit(...)`
- **Storage buckets:** `public-gallery` (public, 15 MB, JPEG/PNG/WebP/AVIF) and `client-galleries` (**private**, 15 MB, JPEG/PNG/WebP/AVIF)

### Granting Admin Role (Only You Can Do This)
New users always start with `role = 'customer'`. Users cannot change their own role. After signing in once with your admin email, run in the Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

### Auth Setup for Phase 3 (Email OTP + Google OAuth)

1. **Custom SMTP with Resend** (*Supabase → Authentication → SMTP Settings*):
   - Host: `smtp.resend.com`
   - Port: `465` (SSL) or `587` (TLS)
   - Username: `resend`
   - Password: your `RESEND_API_KEY`
   - Sender email: address on your verified Resend domain
2. **Email OTP template** (*Supabase → Authentication → Email Templates*):
   - Send `{{ .Token }}` as the one-time verification code (not a magic link).
3. **Google OAuth** (*Google Cloud Console → APIs & Services → Credentials*):
   - Create an OAuth 2.0 Client ID (Web application).
   - Add your Supabase callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) to **Authorized redirect URIs**.
   - Paste the Client ID and Client Secret into *Supabase → Authentication → Providers → Google*.

---

## Resend Domain Verification

1. Open [resend.com/domains](https://resend.com/domains) and add your studio domain.
2. Add the DNS records provided by Resend (SPF, DKIM, and optionally DMARC) at your domain registrar.
3. Wait for status **Verified**.
4. Update `RESEND_FROM_EMAIL` in `.env.local` and Vercel (e.g., `Jenny Digital Studio <hello@yourdomain.com>`).

> **Testing without a verified domain:** While `RESEND_FROM_EMAIL` uses `onboarding@resend.dev`, Resend only delivers test emails to your own Resend account email address. You cannot send *from* a `@gmail.com` or `@outlook.com` address through Resend. Even if email sending fails, enquiries are still safely saved in Supabase and the failure is recorded in `public.enquiries.email_error`.

---

## Vercel Deployment

1. Push your branch to GitHub (confirm `.env` and `.env.local` are **not** staged).
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add every variable from `.env.example`.
4. Set `NEXT_PUBLIC_SITE_URL` to your production domain (e.g. `https://yourdomain.com`).
5. Deploy. After adding your production domain, update Supabase **Auth → URL Configuration** (`Site URL` and `Redirect URLs`) for Phase 3 login.

---

## Security Practices

- Row Level Security (RLS) is enabled on every table in `public`, `private`, and `storage.objects`.
- Roles live in `public.profiles` (never in user-editable `user_metadata`) and are checked on the server.
- Private client photos live in a private bucket (`client-galleries`) accessed only via expiring signed URLs.
- All secret keys stay in environment variables — never in client code or Git.
- Enquiry emails HTML-escape all user input to prevent injection.
- Raw client IP addresses are never stored; rate limiting uses a salted SHA-256 hash.

---

## Troubleshooting

- **`npm` or `node` is not recognized (Windows PowerShell):** Restart your terminal/IDE after installing Node.js, or run for the current session:
  ```powershell
  $env:PATH = "C:\Program Files\nodejs;" + $env:PATH
  npm run dev
  ```
- **Enquiry saves in Supabase but email shows a warning:** Check `email_error` in `public.enquiries`. Before verifying a custom domain, Resend's `onboarding@resend.dev` sender only delivers to your own Resend account email.
- **Changes in `.env` don't take effect:** Next.js gives `.env.local` higher priority than `.env`. Update `.env.local` and restart `npm run dev`.
