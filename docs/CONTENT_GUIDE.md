# Studio Content & Photo Guide

Practical guide for **Jenny Digital Studio** to replace placeholder photos and update studio details without digging through every file.

---

## 1. Studio Details (Single File)

Edit [`src/lib/site.ts`](../src/lib/site.ts) to update any of these site-wide (header, footer, contact page, WhatsApp button, structured data):

- Studio name and tagline
- Full Raopura address
- Phone number (`phoneDisplay`, `phoneHref`, `phoneE164`)
- WhatsApp number (`whatsappNumber` — currently `919825741686`) and default message
- Google Maps directions URL
- Instagram URL & handle
- Working hours (displayed on About, Contact, Footer, and in Google `LocalBusiness` JSON-LD)
- Rating summary line on the Home page (`ratingSummary`)

---

## 2. Replacing Placeholder Photos

Put real photos inside `public/images/` (prefer compressed JPEG/WebP, < 500 KB for web speed).

| Slot | Recommended Ratio / Size | Where to Update |
| --- | --- | --- |
| **Studio logo** | Transparent PNG/SVG | Replace `public/images/logo.png` |
| **Home hero photo** | Landscape `16:10` (e.g. `1600×1000 px`) | Replace `<PhotoPlaceholder ... />` in [`src/app/page.tsx`](../src/app/page.tsx) with `<Image src="/images/hero.jpg" alt="..." fill priority className="object-cover" />` |
| **Service cards (6)** | Landscape `4:3` (e.g. `1200×900 px`) | Add `imageSrc: "/images/service-wedding.jpg"` etc. in [`src/lib/services.ts`](../src/lib/services.ts) |
| **About page photo** | Portrait `4:5` (e.g. `960×1200 px`) | Replace `<PhotoPlaceholder ... />` in [`src/app/about/page.tsx`](../src/app/about/page.tsx) |
| **Work samples gallery** | Mix of portrait (`4:5`, `3:4`) and landscape (`3:2`, `4:3`) | Set `src`, `aspectWidth`, `aspectHeight`, and `orientation` in [`src/lib/gallery.ts`](../src/lib/gallery.ts) *(managed via admin panel in Phase 3)* |

> **Tip:** Always set accurate `aspectWidth` and `aspectHeight` on gallery photos so portraits and landscapes never crop awkwardly or jump while loading.

---

## 3. Blog Posts

Currently stored in [`src/lib/blog.ts`](../src/lib/blog.ts) and also seeded into `public.blog_posts` in Supabase. Once Phase 3 connects the admin panel, you'll create, edit, and publish posts directly from `/admin` without editing code.

---

## 4. Legal Pages (Drafts for Studio Approval)

Both legal pages are clearly marked **Draft for studio approval**:

- [`src/app/privacy/page.tsx`](../src/app/privacy/page.tsx) — covers enquiry collection, Supabase storage, Resend emails, WhatsApp option, OTP login, private client galleries, and deletion requests.
- [`src/app/terms/page.tsx`](../src/app/terms/page.tsx) — covers booking, payment, cancellation, delivery, and photo usage permission.

Review these wording details with the studio owner and remove the "Draft for studio approval" badge once approved.

---

## 5. Granting Yourself Admin Access (Supabase)

Every new account created via Email OTP or Google starts as `customer`. Only the project owner can promote an account to `admin` via the Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

Verify current roles:

```sql
SELECT id, email, role, created_at
FROM public.profiles
ORDER BY created_at DESC;
```

---

## 6. Content Rules

- Do **not** add invented reviews, testimonials, awards, or unverified prices.
- Keep `alt` text short and descriptive on every real photo.
- Ask customer permission before publishing their event photos in the public gallery.
