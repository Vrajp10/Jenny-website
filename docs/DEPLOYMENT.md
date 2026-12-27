# Deployment & Setup Guide

Step-by-step checklist for configuring **Supabase**, **Resend**, **Google OAuth**, and **Vercel**.

---

## 1. Prerequisites

- Node.js LTS installed locally
- A GitHub repository connected to Vercel
- A Supabase project
- A Resend account (and a custom domain for production email delivery)
- A Google Cloud project (for Google OAuth in Phase 3)

---

## 2. Supabase Configuration

The database schema and storage buckets are applied via three migrations:
1. `initial_schema` — tables, indexes, triggers, `private` schema helpers, seeded blog posts, storage buckets & RLS
2. `optimize_rls_policies` — consolidated RLS policies and initplan-safe helpers
3. `enquiry_rate_limit_rpc` — `public.check_enquiry_rate_limit` (`service_role` only)

See [supabase/README.md](../supabase/README.md) for table and bucket details.

### Required Supabase Keys
From **Project Settings → API Keys**:
- `NEXT_PUBLIC_SUPABASE_URL` — Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Publishable key (`sb_publishable_...`) or legacy anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Secret key / `service_role` (**server-only**, never expose to client)

### Granting Admin Role (Only You Can Do This)
After signing in once with your admin email:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

### Auth URL Configuration (Phase 3)
In **Supabase → Authentication → URL Configuration**:
- **Site URL:** `https://yourdomain.com` (or `http://localhost:3000` during local testing)
- **Redirect URLs:**
  - `http://localhost:3000/**`
  - `https://yourdomain.com/**`
  - `https://*.vercel.app/**` (optional, for preview deployments)

---

## 3. Resend Domain Verification & Email Setup

1. Go to [resend.com/domains](https://resend.com/domains) and click **Add Domain**.
2. Enter your studio domain (e.g., `yourdomain.com` or `mail.yourdomain.com`).
3. Add the **SPF**, **DKIM**, and optional **DMARC** DNS records at your domain registrar.
4. Wait until Resend shows status **Verified**.
5. Create an API key in **API Keys** and store it in `RESEND_API_KEY` (server-only).
6. Set environment variables:
   - `RESEND_FROM_EMAIL="Jenny Digital Studio <hello@yourdomain.com>"`
   - `STUDIO_NOTIFICATION_EMAIL=studio@yourdomain.com`

> **Sandbox note:** Before verifying a domain, `onboarding@resend.dev` can only send test emails to your own Resend account email address. Free webmail domains (`@gmail.com`, `@outlook.com`) cannot be used as the `From` sender in Resend.

### Custom SMTP for Supabase Auth (Phase 3)
In **Supabase → Authentication → SMTP Settings**:
- **Enable Custom SMTP:** ON
- **Host:** `smtp.resend.com`
- **Port:** `465` (SSL) or `587` (TLS)
- **Username:** `resend`
- **Password:** your `RESEND_API_KEY`
- **Sender email:** same verified sender address (e.g. `hello@yourdomain.com`)
- **Sender name:** `Jenny Digital Studio`

### OTP Email Template (Phase 3)
In **Supabase → Authentication → Email Templates**, edit the **Magic Link** template to send the **one-time code** instead of a link:

```html
<h2>Your Jenny Digital Studio login code</h2>
<p>Enter this code to sign in:</p>
<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">{{ .Token }}</p>
<p>If you did not request this code, you can safely ignore this email.</p>
```

---

## 4. Google OAuth Setup (Phase 3)

1. Open **Google Cloud Console → APIs & Services → Credentials**.
2. Configure the **OAuth consent screen** (app name: *Jenny Digital Studio*, support email, authorized domain).
3. Create **Credentials → OAuth client ID → Web application**.
4. Under **Authorized redirect URIs**, add:
   ```text
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
5. Copy the **Client ID** and **Client Secret**.
6. In **Supabase → Authentication → Providers → Google**, enable Google and paste both values.

---

## 5. Vercel Deployment

1. Push your approved branch to GitHub. Double-check `.env` and `.env.local` are **not** committed.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Framework Preset is automatically detected as **Next.js**.
4. Under **Settings → Environment Variables**, add all variables from `.env.example`:
   - `NEXT_PUBLIC_SITE_URL` *(your production HTTPS URL)*
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL`
   - `STUDIO_NOTIFICATION_EMAIL`
5. Click **Deploy**.

---

## 6. Post-Deploy Verification Checklist

- [ ] Home, About, Services, Gallery, Blog, Booking, Contact, Privacy, Terms all return `200`
- [ ] Old `.html` URLs (e.g. `/contact.html`, `/gallery.html`) return `308` redirects
- [ ] `/sitemap.xml`, `/robots.txt`, and `/opengraph-image` load cleanly
- [ ] Submitting `/contact` saves a row to `public.enquiries` and sends studio + confirmation emails
- [ ] Clicking **Send on WhatsApp** opens `wa.me/919825741686` with pre-filled details
- [ ] Verify invalid input shows field errors and honeypot submissions are ignored
- [ ] Delete any test enquiry rows from `public.enquiries` before launch
