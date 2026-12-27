-- ============================================================
-- Jenny Digital Studio — Reference Snapshot: 0001_initial_schema
-- Mirrors applied Supabase migration: initial_schema
-- ============================================================

-- 1. Non-exposed private schema for internal helpers & rate limits
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. User profiles (role source of truth — NEVER use user_metadata!)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Admin check helper in non-exposed private schema
CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated, service_role;

-- Helper returning current authenticated user's role safely for WITH CHECK
CREATE OR REPLACE FUNCTION private.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = (SELECT auth.uid());
$$;

REVOKE ALL ON FUNCTION private.current_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.current_user_role() FROM anon;
GRANT EXECUTE ON FUNCTION private.current_user_role() TO authenticated, service_role;

-- Automatically create a customer profile when a user signs up (OTP or Google)
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    lower(COALESCE(NEW.email, '')),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(public.profiles.full_name, EXCLUDED.full_name);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.handle_new_user() FROM anon;
REVOKE ALL ON FUNCTION private.handle_new_user() FROM authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- Sync email updates from auth.users
CREATE OR REPLACE FUNCTION private.handle_user_email_updated()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
      SET email = lower(COALESCE(NEW.email, ''))
      WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_user_email_updated() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.handle_user_email_updated() FROM anon;
REVOKE ALL ON FUNCTION private.handle_user_email_updated() FROM authenticated;

CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_user_email_updated();

-- Backfill existing auth users (if any)
INSERT INTO public.profiles (id, email, full_name, role)
SELECT
  id,
  lower(COALESCE(email, '')),
  COALESCE(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'),
  'customer'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Explicit minimal grants on profiles
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY "Admins read all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "Users update own full_name only"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = (SELECT private.current_user_role())
  );

-- 3. Enquiries (Phase 2 — server-only inserts, admin-only reads/writes)
CREATE TABLE public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  mobile text NOT NULL CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  email text CHECK (
    email IS NULL
    OR (char_length(email) <= 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
  ),
  service text NOT NULL CHECK (char_length(trim(service)) BETWEEN 2 AND 120),
  event_date date NOT NULL,
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'quoted', 'booked', 'closed')),
  admin_notes text NOT NULL DEFAULT '' CHECK (char_length(admin_notes) <= 2000),
  email_studio_sent boolean NOT NULL DEFAULT false,
  email_customer_sent boolean NOT NULL DEFAULT false,
  email_error text,
  source text NOT NULL DEFAULT 'website' CHECK (source IN ('website', 'whatsapp')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiries_status_created_idx ON public.enquiries (status, created_at DESC);
CREATE INDEX enquiries_event_date_idx ON public.enquiries (event_date);
CREATE INDEX enquiries_created_at_idx ON public.enquiries (created_at DESC);

CREATE TRIGGER enquiries_set_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.enquiries FROM anon;
REVOKE ALL ON public.enquiries FROM authenticated;
GRANT SELECT, UPDATE, DELETE ON public.enquiries TO authenticated;
GRANT ALL ON public.enquiries TO service_role;

CREATE POLICY "Admins read enquiries"
  ON public.enquiries FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "Admins update enquiries"
  ON public.enquiries FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins delete enquiries"
  ON public.enquiries FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- 4. Booked dates (Phase 3 — admin manages; public sees dates only via RPC)
CREATE TABLE public.booked_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_date date NOT NULL UNIQUE,
  label text NOT NULL DEFAULT '' CHECK (char_length(label) <= 120),
  enquiry_id uuid REFERENCES public.enquiries(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX booked_dates_enquiry_id_idx ON public.booked_dates (enquiry_id);

CREATE TRIGGER booked_dates_set_updated_at
  BEFORE UPDATE ON public.booked_dates
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.booked_dates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.booked_dates FROM anon;
REVOKE ALL ON public.booked_dates FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booked_dates TO authenticated;
GRANT ALL ON public.booked_dates TO service_role;

CREATE POLICY "Admins manage booked dates"
  ON public.booked_dates FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- Safe public RPC returning ONLY booked date values (no customer details!)
CREATE OR REPLACE FUNCTION public.get_booked_dates(
  from_date date DEFAULT CURRENT_DATE,
  to_date date DEFAULT (CURRENT_DATE + 365)
)
RETURNS TABLE (event_date date)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT bd.event_date
  FROM public.booked_dates AS bd
  WHERE bd.event_date BETWEEN from_date AND to_date
  ORDER BY bd.event_date ASC;
$$;

REVOKE ALL ON FUNCTION public.get_booked_dates(date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_booked_dates(date, date) TO anon, authenticated, service_role;

-- 5. Public portfolio gallery photos (Phase 3)
CREATE TABLE public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  category text NOT NULL CHECK (category IN ('wedding', 'family', 'event', 'maternity', 'portrait', 'corporate', 'editing')),
  storage_path text NOT NULL UNIQUE,
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  alt_text text NOT NULL DEFAULT '' CHECK (char_length(alt_text) <= 240),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX gallery_photos_public_idx
  ON public.gallery_photos (is_published, category, sort_order, created_at DESC);
CREATE INDEX gallery_photos_uploaded_by_idx
  ON public.gallery_photos (uploaded_by);

CREATE TRIGGER gallery_photos_set_updated_at
  BEFORE UPDATE ON public.gallery_photos
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.gallery_photos FROM anon;
REVOKE ALL ON public.gallery_photos FROM authenticated;
GRANT SELECT ON public.gallery_photos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.gallery_photos TO authenticated;
GRANT ALL ON public.gallery_photos TO service_role;

CREATE POLICY "Anyone views published gallery photos"
  ON public.gallery_photos FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

CREATE POLICY "Admins view all gallery photos"
  ON public.gallery_photos FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "Admins insert gallery photos"
  ON public.gallery_photos FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins update gallery photos"
  ON public.gallery_photos FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins delete gallery photos"
  ON public.gallery_photos FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- 6. Blog posts (Phase 3)
CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 180),
  category text NOT NULL CHECK (char_length(trim(category)) BETWEEN 2 AND 60),
  excerpt text NOT NULL CHECK (char_length(excerpt) <= 500),
  content text NOT NULL DEFAULT '',
  cover_image_path text,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX blog_posts_public_idx
  ON public.blog_posts (is_published, published_at DESC);
CREATE INDEX blog_posts_author_id_idx
  ON public.blog_posts (author_id);

CREATE TRIGGER blog_posts_set_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.blog_posts FROM anon;
REVOKE ALL ON public.blog_posts FROM authenticated;
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.blog_posts TO authenticated;
GRANT ALL ON public.blog_posts TO service_role;

CREATE POLICY "Anyone views published blog posts"
  ON public.blog_posts FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

CREATE POLICY "Admins view all blog posts"
  ON public.blog_posts FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "Admins insert blog posts"
  ON public.blog_posts FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins update blog posts"
  ON public.blog_posts FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins delete blog posts"
  ON public.blog_posts FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- Seed the 3 existing blog posts from the original site
INSERT INTO public.blog_posts (slug, title, category, excerpt, content, is_published, published_at)
VALUES
  (
    'getting-ready-for-a-wedding-shoot',
    'Getting ready for a wedding shoot',
    'Weddings',
    'Share the function timings early, list the family photos you must have, and choose one relative to help gather people.',
    'Share the function timings early, list the family photos you must have, and choose one relative to help gather people.',
    true,
    now()
  ),
  (
    'what-to-wear-for-family-photos',
    'What to wear for family photos',
    'Family',
    'Pick two or three colours that go well together. Avoid large logos, and wear clothes you can sit and move in.',
    'Pick two or three colours that go well together. Avoid large logos, and wear clothes you can sit and move in.',
    true,
    now()
  ),
  (
    'planning-a-newborn-shoot',
    'Planning a newborn shoot',
    'Newborn',
    'Keep the room warm, feed the baby before starting, and leave extra time for breaks.',
    'Keep the room warm, feed the baby before starting, and leave extra time for breaks.',
    true,
    now()
  )
ON CONFLICT (slug) DO NOTHING;

-- 7. Private client galleries (Phase 4)
CREATE TABLE public.client_galleries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  customer_email text NOT NULL CHECK (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  customer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_date date,
  max_selections integer CHECK (max_selections IS NULL OR max_selections > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'shared', 'selection_submitted', 'completed')),
  selection_submitted_at timestamptz,
  selection_note text NOT NULL DEFAULT '' CHECK (char_length(selection_note) <= 1000),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX client_galleries_customer_email_idx
  ON public.client_galleries (lower(customer_email));
CREATE INDEX client_galleries_customer_user_id_idx
  ON public.client_galleries (customer_user_id);
CREATE INDEX client_galleries_status_created_idx
  ON public.client_galleries (status, created_at DESC);
CREATE INDEX client_galleries_created_by_idx
  ON public.client_galleries (created_by);

CREATE TRIGGER client_galleries_set_updated_at
  BEFORE UPDATE ON public.client_galleries
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.client_galleries ENABLE ROW LEVEL SECURITY;

-- Helper checking if current authenticated user can view a given gallery
CREATE OR REPLACE FUNCTION private.can_access_gallery(target_gallery_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.client_galleries g
    WHERE g.id = target_gallery_id
      AND (
        (SELECT private.is_admin())
        OR (
          g.status IN ('shared', 'selection_submitted', 'completed')
          AND (
            g.customer_user_id = (SELECT auth.uid())
            OR lower(g.customer_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
          )
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION private.can_access_gallery(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.can_access_gallery(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION private.can_access_gallery(uuid) TO authenticated, service_role;

REVOKE ALL ON public.client_galleries FROM anon;
REVOKE ALL ON public.client_galleries FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_galleries TO authenticated;
GRANT ALL ON public.client_galleries TO service_role;

CREATE POLICY "Admins manage client galleries"
  ON public.client_galleries FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Customers view assigned shared galleries"
  ON public.client_galleries FOR SELECT
  TO authenticated
  USING (
    status IN ('shared', 'selection_submitted', 'completed')
    AND (
      customer_user_id = (SELECT auth.uid())
      OR lower(customer_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
    )
  );

-- 8. Private client gallery photos (Phase 4)
CREATE TABLE public.client_gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gallery_id uuid NOT NULL REFERENCES public.client_galleries(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  filename text NOT NULL CHECK (char_length(filename) <= 255),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX client_gallery_photos_gallery_idx
  ON public.client_gallery_photos (gallery_id, sort_order, created_at);

ALTER TABLE public.client_gallery_photos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.client_gallery_photos FROM anon;
REVOKE ALL ON public.client_gallery_photos FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_gallery_photos TO authenticated;
GRANT ALL ON public.client_gallery_photos TO service_role;

CREATE POLICY "Admins manage client gallery photos"
  ON public.client_gallery_photos FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Customers view photos in assigned galleries"
  ON public.client_gallery_photos FOR SELECT
  TO authenticated
  USING ((SELECT private.can_access_gallery(gallery_id)));

-- 9. Album selections submitted by customers (Phase 4)
CREATE TABLE public.client_gallery_selections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gallery_id uuid NOT NULL REFERENCES public.client_galleries(id) ON DELETE CASCADE,
  photo_id uuid NOT NULL REFERENCES public.client_gallery_photos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gallery_id, photo_id)
);

CREATE INDEX client_gallery_selections_gallery_idx
  ON public.client_gallery_selections (gallery_id);
CREATE INDEX client_gallery_selections_photo_idx
  ON public.client_gallery_selections (photo_id);
CREATE INDEX client_gallery_selections_user_idx
  ON public.client_gallery_selections (user_id);

ALTER TABLE public.client_gallery_selections ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.client_gallery_selections FROM anon;
REVOKE ALL ON public.client_gallery_selections FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.client_gallery_selections TO authenticated;
GRANT ALL ON public.client_gallery_selections TO service_role;

CREATE POLICY "Admins manage gallery selections"
  ON public.client_gallery_selections FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Customers view selections for assigned galleries"
  ON public.client_gallery_selections FOR SELECT
  TO authenticated
  USING ((SELECT private.can_access_gallery(gallery_id)));

CREATE POLICY "Customers select photos in open assigned galleries"
  ON public.client_gallery_selections FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.client_galleries g
      JOIN public.client_gallery_photos p ON p.gallery_id = g.id
      WHERE g.id = gallery_id
        AND p.id = photo_id
        AND g.status = 'shared'
        AND (
          g.customer_user_id = (SELECT auth.uid())
          OR lower(g.customer_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        )
    )
  );

CREATE POLICY "Customers remove selections in open assigned galleries"
  ON public.client_gallery_selections FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.client_galleries g
      WHERE g.id = gallery_id
        AND g.status = 'shared'
        AND (
          g.customer_user_id = (SELECT auth.uid())
          OR lower(g.customer_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        )
    )
  );

-- 10. Rate limit log (private schema — server service_role only)
CREATE TABLE private.enquiry_rate_limits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiry_rate_limits_ip_created_idx
  ON private.enquiry_rate_limits (ip_hash, created_at DESC);

ALTER TABLE private.enquiry_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON private.enquiry_rate_limits FROM PUBLIC;
REVOKE ALL ON private.enquiry_rate_limits FROM anon;
REVOKE ALL ON private.enquiry_rate_limits FROM authenticated;
GRANT ALL ON private.enquiry_rate_limits TO service_role;

-- 11. Storage buckets & RLS policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-gallery',
    'public-gallery',
    true,
    15728640,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'client-galleries',
    'client-galleries',
    false,
    15728640,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  )
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- public-gallery: anyone reads, only admins upload/update/delete
CREATE POLICY "Public reads portfolio images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'public-gallery');

CREATE POLICY "Admins upload portfolio images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'public-gallery' AND (SELECT private.is_admin()));

CREATE POLICY "Admins update portfolio images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'public-gallery' AND (SELECT private.is_admin()))
  WITH CHECK (bucket_id = 'public-gallery' AND (SELECT private.is_admin()));

CREATE POLICY "Admins delete portfolio images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'public-gallery' AND (SELECT private.is_admin()));

-- client-galleries (PRIVATE bucket): admins manage; assigned customers read own gallery folder only
CREATE POLICY "Admins upload private client photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'client-galleries' AND (SELECT private.is_admin()));

CREATE POLICY "Admins update private client photos"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'client-galleries' AND (SELECT private.is_admin()))
  WITH CHECK (bucket_id = 'client-galleries' AND (SELECT private.is_admin()));

CREATE POLICY "Admins delete private client photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'client-galleries' AND (SELECT private.is_admin()));

CREATE POLICY "Admins read all private client photos"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'client-galleries' AND (SELECT private.is_admin()));

CREATE POLICY "Customers read assigned private client photos"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'client-galleries'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND (SELECT private.can_access_gallery(((storage.foldername(name))[1])::uuid))
  );
