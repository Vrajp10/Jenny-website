# Contributing & Development Workflow

Guidelines for making changes safely to **Jenny Digital Studio**.

## Setup

1. Ensure Node.js LTS is installed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and fill in your local credentials.
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Windows PowerShell Note

If `npm` or `node` isn't found in an older terminal session, add Node.js to the current session's `PATH`:

```powershell
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
npm run dev
```

## Before Committing

Run all checks and confirm zero errors:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Rules & Conventions

- **Never commit secrets:** Keep `.env` and `.env.local` out of Git. Only `.env.example` (with empty placeholders) belongs in source control.
- **Keep real content honest:** Do not invent reviews, awards, testimonials, or pricing. Use clearly marked `<PhotoPlaceholder />` components where studio photography is missing.
- **Accessibility & contrast:** Preserve visible `:focus-visible` states, `prefers-reduced-motion: reduce`, semantic HTML, and ≥ 4.5:1 text contrast (white on `#0852a0`, `#0B1F3A` on `#0a9bdc`).
- **Database changes:** Keep RLS enabled on every new table and storage bucket, avoid `user_metadata` for roles, and regenerate `src/lib/supabase/database.types.ts` after schema updates.
- **Dependency pinning:** When installing Supabase packages, pin exact versions (`npm install --save-exact ...`) and commit `package-lock.json`.

## Swapping Placeholder Photos

- **Logo:** `public/images/logo.png`
- **Hero:** replace `<PhotoPlaceholder />` in `src/app/page.tsx`
- **Services:** set `imageSrc` in `src/lib/services.ts`
- **Gallery:** set `src`, `aspectWidth`, `aspectHeight`, and `orientation` in `src/lib/gallery.ts` (Phase 3 moves these to the admin panel + Supabase Storage)
