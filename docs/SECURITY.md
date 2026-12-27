# Security Policy & Controls

Security design and operational practices for **Jenny Digital Studio**.

## Core Security Guarantees

1. **Row Level Security (RLS) everywhere**
   - Every table in `public`, `private`, and `storage.objects` has RLS enabled.
   - Least-privilege SQL `GRANT`s ensure `anon` only reads published `gallery_photos`, published `blog_posts`, and the date-only `public.get_booked_dates()` RPC.
2. **Server-side authorization & role integrity**
   - User roles (`customer` / `admin`) are stored in `public.profiles` — never in user-editable `user_metadata`.
   - Column-level grants restrict authenticated users to updating only `full_name` on their own profile, and a `WITH CHECK` policy blocks any role escalation.
   - Admin checks run on the server and inside `private.is_admin()` (`SECURITY DEFINER`, `SET search_path = ''`, non-exposed `private` schema).
3. **Private client galleries**
   - Client photos live in the **private** `client-galleries` bucket (`public = false`).
   - Access requires matching `customer_user_id` or verified `customer_email` on a shared gallery (or being an `admin`).
   - Browser delivery uses expiring signed URLs only (Phase 4).
4. **Secret isolation**
   - `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_PASSWORD`, and `RESEND_API_KEY` are strictly server-only and never prefixed with `NEXT_PUBLIC_`.
   - `.gitignore` excludes `.env` and `.env.*` while allowing `.env.example`.
5. **Enquiry API hardening**
   - Strict Zod validation (service enum, IST future date range, 10-digit Indian mobile format, length caps).
   - Hidden honeypot field and minimum fill-time check.
   - Rate limiting via `public.check_enquiry_rate_limit()` (`service_role` only), keyed by a salted SHA-256 IP hash (raw IPs are never stored).
   - All user input in Resend HTML emails is HTML-escaped.
   - Save-first design prevents lost enquiries if email sending fails.

## Secret Rotation Checklist

If any key is ever pasted publicly or committed accidentally:

1. **Resend:** Revoke the compromised key in *Resend → API Keys*, create a new one, update `.env.local` and Vercel.
2. **Supabase:** Rotate the secret / `service_role` key in *Supabase → Project Settings → API Keys*, update `.env.local` and Vercel.
3. **Database password:** Reset in *Supabase → Project Settings → Database* and update `SUPABASE_DB_PASSWORD`.
4. **Git history:** If a secret was committed to Git, assume it is compromised — rotate first, then remove from history.

## Security Testing Checklist (Per Phase)

- [x] Verify `anon` cannot read `public.enquiries`, `public.profiles`, `public.booked_dates`, or private gallery tables.
- [x] Verify `public.check_enquiry_rate_limit` is not callable by `anon` or `authenticated`.
- [x] Verify enquiry form rejects malformed input, honeypot spam, and instant bot submissions.
- [ ] *(Phase 3)* Verify a `customer` cannot access `/admin` pages or API routes, even by calling them directly.
- [ ] *(Phase 3)* Verify `public.get_booked_dates()` returns dates only, never customer names, phones, emails, or notes.
- [ ] *(Phase 4)* Verify Customer A cannot list, read, sign URLs for, or submit selections on Customer B's private gallery.
