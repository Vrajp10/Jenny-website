# Supabase Database Setup

The remote Supabase project (`Vrajp10's Project`, ref `ijfpjgjqfhtarbqyinnq`) has the full RLS-protected schema applied via three migrations:

1. [`schema/0001_initial_schema.sql`](schema/0001_initial_schema.sql) — mirrors applied migration `initial_schema` (tables, indexes, triggers, `private` schema helpers, public booked-dates RPC, seeded blog posts, storage buckets & RLS policies).
2. [`schema/0002_optimize_rls_policies.sql`](schema/0002_optimize_rls_policies.sql) — mirrors applied migration `optimize_rls_policies` (consolidates permissive RLS policies per `(table, role, action)` and uses initplan-safe `(SELECT private.current_user_email())` helpers).
3. [`schema/0003_enquiry_rate_limit_rpc.sql`](schema/0003_enquiry_rate_limit_rpc.sql) — mirrors applied migration `enquiry_rate_limit_rpc` (`public.check_enquiry_rate_limit`, executable by `service_role` only).

> **Note:** These snapshots are kept in `supabase/schema/` rather than `supabase/migrations/` because the migrations were applied directly through Supabase MCP without local CLI timestamps. For full column specs and the ER diagram, see [`../docs/DATABASE.md`](../docs/DATABASE.md).

## Tables (all with Row Level Security enabled)

| Table | Access |
| --- | --- |
| `public.profiles` | Role source of truth (`customer` / `admin`). Users read own row and can update only `full_name`; never `role`. |
| `public.enquiries` | Server-only inserts (`service_role`). Admin-only read, update, delete. |
| `public.booked_dates` | Admin-only CRUD. Public reads **dates only** (zero customer details) via `public.get_booked_dates()`. |
| `public.gallery_photos` | Public reads published rows; admin manages all. |
| `public.blog_posts` | Public reads published rows (3 original posts seeded); admin manages all. |
| `public.client_galleries` | Admin manages all; assigned customer reads own shared gallery only. |
| `public.client_gallery_photos` | Admin manages all; assigned customer reads photos in own shared gallery only. |
| `public.client_gallery_selections` | Admin manages all; assigned customer edits selections only while gallery status is `shared`. |
| `private.enquiry_rate_limits` | Non-exposed schema, server `service_role` only. |

## Storage Buckets

- **`public-gallery`** (`public: true`, 15 MB limit, JPEG/PNG/WebP/AVIF) — public reads; admin-only writes.
- **`client-galleries`** (`public: false`, **private**, 15 MB limit, JPEG/PNG/WebP/AVIF) — admin manages; assigned customer reads only objects under `<gallery_id>/...` via expiring signed URLs.

## Granting Admin Access (Only You Can Do This)

Every new user created via Email OTP or Google OAuth automatically gets `role = 'customer'`. Users cannot change their own role.

After you sign in once with your own email, promote yourself in the **Supabase SQL Editor**:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

To verify:

```sql
SELECT id, email, role FROM public.profiles ORDER BY created_at DESC;
```
