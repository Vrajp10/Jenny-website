# Architecture

System design and data flows for the **Jenny Digital Studio** website.

## High-Level Stack

```mermaid
flowchart LR
  Visitor["Visitor / Customer / Admin"] --> Next["Next.js 16 App Router (Vercel)"]
  Next --> PublicPages["Static & SSR Pages"]
  Next --> API["Server API Routes (/api/enquiry)"]
  API --> SupabaseDB["Supabase Postgres (RLS)"]
  API --> Resend["Resend Email API"]
  Next --> SupabaseAuth["Supabase Auth (OTP + Google OAuth — Phase 3)"]
  Next --> Storage["Supabase Storage (public-gallery & private client-galleries)"]
```

## Key Design Decisions

- **Photography-first UI:** White `#FFFFFF` canvas, deep navy `#0B1F3A`, logo blues `#0852a0` and `#0a9bdc`, `Bricolage Grotesque` headings, `Source Sans 3` body text. Masonry columns preserve natural portrait and landscape ratios.
- **Single source of truth:** Studio metadata (address, phone, hours, WhatsApp `919825741686`, Google Maps, Instagram) lives in `src/lib/site.ts`.
- **Legacy URL safety:** Permanent `308` redirects in `next.config.ts` map every old `.html` URL to its App Router route.
- **Save-first enquiry flow:** Enquiries are validated on the server and persisted to Supabase **before** sending email, so email outages never lose a lead.
- **Role source of truth:** Authorization roles (`customer` / `admin`) live strictly in `public.profiles` — never in user-editable `user_metadata`.

## Phase 2 Enquiry Flow (`POST /api/enquiry`)

```mermaid
sequenceDiagram
  participant User as Customer Browser
  participant Form as EnquiryForm.tsx
  participant API as POST /api/enquiry
  participant DB as Supabase Postgres
  participant Mail as Resend

  User->>Form: Fill details + submit
  Form->>API: JSON payload (incl. honeypot + formStartedAt)
  API->>API: Zod validation + honeypot + min fill time
  API->>DB: RPC check_enquiry_rate_limit(sha256(salt + ip))
  alt Rate limit exceeded
    API-->>Form: 429 Too Many Requests
  else Allowed
    API->>DB: INSERT into public.enquiries (status='new')
    API->>Mail: Studio alert email (+ optional customer confirmation)
    API->>DB: UPDATE email_studio_sent / email_customer_sent / email_error
    API-->>Form: 201 Created (referenceId + WhatsApp link)
  end
```

### API Contract: `POST /api/enquiry`

**Request body (JSON):**

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | `string` | Yes | 2–120 chars |
| `mobile` | `string` | Yes | Normalized to 10-digit Indian mobile (`^[6-9][0-9]{9}$`) |
| `email` | `string` | No | Valid email, max 254 chars |
| `service` | `string` | Yes | Must match a service title in `src/lib/services.ts` |
| `eventDate` | `string` | Yes | Valid `YYYY-MM-DD`, today or future (IST), within 3 years |
| `message` | `string` | No | Max 2000 chars |
| `website` | `string` | No | Honeypot — must stay empty |
| `formStartedAt` | `number` | No | Render timestamp (ms) for bot-speed check |

**Responses:**
- `201 Created` — `{ ok: true, referenceId, studioEmailSent, customerEmailSent, emailWarning }`
- `200 OK` — silent bot drop when honeypot is populated
- `400 Bad Request` — validation failure (`fieldErrors`) or submit-too-fast rejection
- `429 Too Many Requests` — more than 5 enquiries in 15 minutes from the same hashed IP
- `500 Internal Server Error` — database insert failed (form keeps WhatsApp fallback available)

## Planned Flows

- **Phase 3 (Auth, Admin & Public Dates):**
  - Passwordless Email OTP (`{{ .Token }}` via Resend SMTP) + Google OAuth via Supabase Auth (`@supabase/ssr`).
  - Role-checked admin routes managing `enquiries`, `gallery_photos`, `blog_posts`, and `booked_dates`.
  - Public enquiry date picker reads `public.get_booked_dates()` (returns dates only — zero customer details).
- **Phase 4 (Private Client Galleries):**
  - Admin creates a `client_galleries` row assigned to `customer_email` and uploads photos into the **private** `client-galleries` bucket under `<gallery_id>/...`.
  - Server generates expiring signed URLs only after verifying the signed-in user matches the gallery or is an `admin`.
  - Customer selects album photos and submits; server locks selection status and notifies the studio via Resend.

## Related Docs

- [README.md](../README.md) — Overview, routes, local dev, and troubleshooting
- [DATABASE.md](DATABASE.md) — ER diagram, columns, RLS access matrix, and RPCs
- [API.md](API.md) — Endpoint contracts and validation rules
- [DEPLOYMENT.md](DEPLOYMENT.md) — Supabase, Resend, Google OAuth, and Vercel launch guide
- [SECURITY.md](SECURITY.md) — RLS policies, secret handling, and threat controls
- [TESTING.md](TESTING.md) — Verification checklists across Phases 1–4
- [supabase/README.md](../supabase/README.md) — Schema snapshots and admin promotion SQL
