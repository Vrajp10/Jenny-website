# API Reference

Server endpoints for **Jenny Digital Studio**.

---

## Live Endpoints

### `POST /api/enquiry`

Validates a website enquiry on the server, applies spam & rate-limit checks, **saves to Supabase first**, and then sends notification/confirmation emails via Resend.

**Implementation:** [`src/app/api/enquiry/route.ts`](../src/app/api/enquiry/route.ts)  
**Validation:** [`src/lib/enquiry/validation.ts`](../src/lib/enquiry/validation.ts)  
**Rate limiter:** [`src/lib/enquiry/rate-limit.ts`](../src/lib/enquiry/rate-limit.ts)  
**Email sender:** [`src/lib/enquiry/email.ts`](../src/lib/enquiry/email.ts)

#### Request Headers

```http
Content-Type: application/json
```

#### Request Body

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Trimmed, 2–120 characters |
| `mobile` | `string` | Yes | Strips non-digits (accepts optional `+91` or leading `0`), must match `^[6-9][0-9]{9}$` |
| `email` | `string` | No | Empty allowed; otherwise valid email, max 254 characters (lowercased) |
| `service` | `string` | Yes | Exact title from `services` in `src/lib/services.ts` |
| `eventDate` | `string` | Yes | Valid calendar date `YYYY-MM-DD`, today or later in `Asia/Kolkata` (IST), max 3 years ahead |
| `message` | `string` | No | Trimmed, max 2000 characters |
| `website` | `string` | No | Hidden honeypot field — must stay empty for real submissions |
| `formStartedAt` | `number` | No | Unix ms timestamp when form rendered; rejected if submitted in `< 2000 ms` |

#### Allowed `service` Values

- `Wedding and engagement`
- `Events and parties`
- `Maternity and newborn`
- `Family and portraits`
- `Corporate and product`
- `Photo editing`

#### Responses

##### `201 Created` — Saved successfully
```json
{
  "ok": true,
  "referenceId": "8dbd8c28-8523-478f-aa73-ec9b607f0511",
  "studioEmailSent": true,
  "customerEmailSent": true,
  "emailWarning": false
}
```
If Resend fails, the enquiry **remains saved** in `public.enquiries`, `email_error` is logged on the row, and the API still returns `201` with `emailWarning: true`.

##### `200 OK` — Honeypot triggered (silent drop)
```json
{
  "ok": true,
  "referenceId": "received",
  "studioEmailSent": false,
  "customerEmailSent": false,
  "emailWarning": false
}
```
Nothing is saved and no email is sent.

##### `400 Bad Request` — Validation error
```json
{
  "ok": false,
  "error": "Please check the highlighted fields and try again.",
  "fieldErrors": {
    "mobile": "Please enter a valid 10-digit Indian mobile number."
  }
}
```

##### `400 Bad Request` — Submitted too fast (`< 2s`)
```json
{
  "ok": false,
  "error": "Please wait a moment before submitting your enquiry."
}
```

##### `429 Too Many Requests` — Rate limit exceeded
Limit: **5 enquiries per 15 minutes** per salted SHA-256 IP hash.
```json
{
  "ok": false,
  "error": "Too many enquiries sent from this connection. Please wait 15 minutes or reach us on WhatsApp."
}
```

##### `500 Internal Server Error` — Database insert error
```json
{
  "ok": false,
  "error": "We could not save your enquiry right now. Please try again or send it on WhatsApp."
}
```

#### Quick Test (PowerShell)

```powershell
$past = ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) - 5000
$body = @{
  name = "Test Visitor"
  mobile = "9825741686"
  email = ""
  service = "Wedding and engagement"
  eventDate = (Get-Date).AddDays(30).ToString("yyyy-MM-dd")
  message = "Testing local API"
  formStartedAt = $past
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/enquiry" -Method POST -ContentType "application/json" -Body $body
```

---

## Planned Endpoints (Phases 3–4)

### Phase 3 — Auth, Admin & Booked Dates
- `GET /auth/callback` — OAuth callback handler (Google sign-in code exchange)
- `GET /api/booked-dates` — Public endpoint (or direct RPC `get_booked_dates`) returning booked `YYYY-MM-DD` strings only
- Admin server actions / routes (server-checked `profiles.role === 'admin'`):
  - Manage enquiries (`new` / `quoted` / `booked` / `closed`, admin notes, mark date booked)
  - Upload, reorder, publish/unpublish, and delete portfolio photos (`public-gallery`)
  - Create, edit, publish/unpublish, and delete blog posts
  - Add and remove booked dates

### Phase 4 — Private Client Galleries
- Admin server actions to create a gallery, assign `customer_email`, upload photos to `client-galleries/<gallery_id>/...`, and toggle status (`draft` / `shared` / `completed`)
- Signed URL generation for assigned customer or admin only (expiring URLs)
- Customer album selection toggle & final submit endpoint (locks status to `selection_submitted` and sends studio email via Resend)
