# Database Schema

Complete reference for the **Jenny Digital Studio** Supabase Postgres database (Postgres 17, Row Level Security enabled on every table).

Reference SQL snapshots live in [`supabase/schema/`](../supabase/schema/):

- [`0001_initial_schema.sql`](../supabase/schema/0001_initial_schema.sql)
- [`0002_optimize_rls_policies.sql`](../supabase/schema/0002_optimize_rls_policies.sql)
- [`0003_enquiry_rate_limit_rpc.sql`](../supabase/schema/0003_enquiry_rate_limit_rpc.sql)

Generated TypeScript types live in [`src/lib/supabase/database.types.ts`](../src/lib/supabase/database.types.ts).

---

## Entity Relationship Diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "auto-created"
  AUTH_USERS ||--o{ GALLERY_PHOTOS : "uploaded_by"
  AUTH_USERS ||--o{ BLOG_POSTS : "author_id"
  ENQUIRIES ||--o{ BOOKED_DATES : "enquiry_id"
  AUTH_USERS ||--o{ CLIENT_GALLERIES : "customer_user_id / created_by"
  CLIENT_GALLERIES ||--o{ CLIENT_GALLERY_PHOTOS : "contains"
  CLIENT_GALLERIES ||--o{ CLIENT_GALLERY_SELECTIONS : "has"
  CLIENT_GALLERY_PHOTOS ||--o{ CLIENT_GALLERY_SELECTIONS : "selected_in"
  AUTH_USERS ||--o{ CLIENT_GALLERY_SELECTIONS : "user_id"

  PROFILES {
    uuid id PK
    text email UK
    text full_name
    text role "customer | admin"
  }
  ENQUIRIES {
    uuid id PK
    text name
    text mobile
    text email
    text service
    date event_date
    text status "new | quoted | booked | closed"
    boolean email_studio_sent
    boolean email_customer_sent
    text email_error
  }
  BOOKED_DATES {
    uuid id PK
    date event_date UK
    text label
    uuid enquiry_id FK
  }
  GALLERY_PHOTOS {
    uuid id PK
    text title
    text category
    text storage_path UK
    boolean is_published
    integer sort_order
  }
  BLOG_POSTS {
    uuid id PK
    text slug UK
    text title
    text category
    boolean is_published
  }
  CLIENT_GALLERIES {
    uuid id PK
    text title
    text customer_email
    uuid customer_user_id FK
    text status "draft | shared | selection_submitted | completed"
    integer max_selections
  }
  CLIENT_GALLERY_PHOTOS {
    uuid id PK
    uuid gallery_id FK
    text storage_path UK
    text filename
  }
  CLIENT_GALLERY_SELECTIONS {
    uuid id PK
    uuid gallery_id FK
    uuid photo_id FK
    uuid user_id FK
  }
```

---

## Tables & Access Matrix

| Table | Schema | `anon` | `authenticated` (customer) | `authenticated` (admin) | `service_role` |
| --- | --- | --- | --- | --- | --- |
| `profiles` | `public` | None | `SELECT` own row; `UPDATE (full_name)` own row only | `SELECT` all rows; cannot self-escalate `role` | Full |
| `enquiries` | `public` | None | None | `SELECT`, `UPDATE`, `DELETE` | Full (used by `POST /api/enquiry`) |
| `booked_dates` | `public` | None (use RPC) | None (use RPC) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Full |
| `gallery_photos` | `public` | `SELECT` published | `SELECT` published | Full | Full |
| `blog_posts` | `public` | `SELECT` published | `SELECT` published | Full | Full |
| `client_galleries` | `public` | None | `SELECT` own shared/submitted/completed galleries | Full | Full |
| `client_gallery_photos` | `public` | None | `SELECT` photos in own accessible galleries | Full | Full |
| `client_gallery_selections` | `public` | None | `SELECT` own accessible; `INSERT`/`DELETE` only when gallery status is `shared` | Full | Full |
| `enquiry_rate_limits` | `private` | None | None | None | Full |

> **Why `role` is safe:** `role` lives strictly in `public.profiles` (never in user-editable `user_metadata`). New users are forced to `'customer'` by `private.handle_new_user()`, column-level grants only expose `UPDATE (full_name)`, and `WITH CHECK` blocks modifying `role`.

---

## Key Table Details

### `public.enquiries`
- `name`: 2–120 chars (trimmed)
- `mobile`: regex `^[6-9][0-9]{9}$` (10-digit Indian mobile)
- `email`: optional, nullable, max 254 chars
- `service`: 2–120 chars
- `event_date`: `date`
- `message`: max 2000 chars (default `''`)
- `status`: `'new' | 'quoted' | 'booked' | 'closed'` (default `'new'`)
- `admin_notes`: max 2000 chars (default `''`)
- `email_studio_sent` / `email_customer_sent`: delivery tracking booleans
- `email_error`: nullable error text recorded if Resend fails
- `source`: `'website' | 'whatsapp'`

### `public.gallery_photos`
- `category`: `'wedding' | 'family' | 'event' | 'maternity' | 'portrait' | 'corporate' | 'editing'`
- `storage_path`: unique path inside `public-gallery` bucket
- `width` / `height`: positive integers (or null) for preserving portrait/landscape aspect ratios

### `public.blog_posts`
- Seeded with the 3 original posts from the static site:
  - `getting-ready-for-a-wedding-shoot`
  - `what-to-wear-for-family-photos`
  - `planning-a-newborn-shoot`

### `public.client_galleries`
- `status`: `'draft' | 'shared' | 'selection_submitted' | 'completed'`
- Customers can see a gallery only once status is **not** `'draft'`, and only if `customer_user_id = auth.uid()` OR `lower(customer_email) = current_user_email()`.
- Customers can add/remove selections **only** while `status = 'shared'`.

---

## Functions & RPCs

| Function | Schema | Executable By | Purpose |
| --- | --- | --- | --- |
| `public.get_booked_dates(from_date, to_date)` | `public` | `anon`, `authenticated`, `service_role` | Returns **only** `event_date` rows in range (zero customer details) |
| `public.check_enquiry_rate_limit(p_ip_hash, p_window_seconds, p_max_requests)` | `public` | `service_role` only | Prunes entries > 24h, checks rate limit window, records attempt atomically |
| `private.is_admin()` | `private` | `authenticated`, `service_role` | Checks `public.profiles.role = 'admin'` for `auth.uid()` |
| `private.current_user_role()` | `private` | `authenticated`, `service_role` | Returns current user's role for `WITH CHECK` policies |
| `private.current_user_email()` | `private` | `authenticated`, `service_role` | Lowercased email from JWT for gallery ownership checks |
| `private.can_access_gallery(target_gallery_id)` | `private` | `authenticated`, `service_role` | True for admins or assigned customer on non-draft gallery |
| `private.can_edit_gallery_selection(target_gallery_id)` | `private` | `authenticated`, `service_role` | True for assigned customer only while gallery status is `shared` |
| `private.handle_new_user()` | `private` | Trigger on `auth.users` | Auto-inserts `public.profiles` with `role = 'customer'` |
| `private.handle_user_email_updated()` | `private` | Trigger on `auth.users` | Keeps `public.profiles.email` synced |
| `private.set_updated_at()` | `private` | Table triggers | Updates `updated_at` timestamp before every update |

---

## Storage Buckets

| Bucket | Public | Size Limit | Allowed MIME Types | Access Rule |
| --- | --- | --- | --- | --- |
| `public-gallery` | Yes | 15 MB | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | Anyone reads; admins insert/update/delete |
| `client-galleries` | **No (Private)** | 15 MB | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | Admins manage all; assigned customer reads only `<gallery_id>/...` via expiring signed URLs |

---

## Related Docs

- [supabase/README.md](../supabase/README.md) — Quick setup & admin promotion SQL
- [SECURITY.md](SECURITY.md) — RLS principles and secret rotation
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design and flows
