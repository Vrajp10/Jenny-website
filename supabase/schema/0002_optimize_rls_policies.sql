-- ============================================================
-- Jenny Digital Studio — Reference Snapshot: 0002_optimize_rls_policies
-- Mirrors applied Supabase migration: optimize_rls_policies
-- ============================================================

-- Consolidate permissive policies per (table, role, action) and avoid per-row auth initplan re-evaluation

CREATE OR REPLACE FUNCTION private.current_user_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''));
$$;

REVOKE ALL ON FUNCTION private.current_user_email() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.current_user_email() FROM anon;
GRANT EXECUTE ON FUNCTION private.current_user_email() TO authenticated, service_role;

-- 1. profiles: single SELECT policy for authenticated
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins read all profiles" ON public.profiles;
CREATE POLICY "Users read own profile or admins read all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (SELECT private.is_admin())
  );

-- 2. gallery_photos: anon reads published; authenticated uses single SELECT policy
DROP POLICY IF EXISTS "Anyone views published gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins view all gallery photos" ON public.gallery_photos;
CREATE POLICY "Anon views published gallery photos"
  ON public.gallery_photos FOR SELECT
  TO anon
  USING (is_published = true);

CREATE POLICY "Authenticated views published or admin views all gallery photos"
  ON public.gallery_photos FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

-- 3. blog_posts: anon reads published; authenticated uses single SELECT policy
DROP POLICY IF EXISTS "Anyone views published blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Admins view all blog posts" ON public.blog_posts;
CREATE POLICY "Anon views published blog posts"
  ON public.blog_posts FOR SELECT
  TO anon
  USING (is_published = true);

CREATE POLICY "Authenticated views published or admin views all blog posts"
  ON public.blog_posts FOR SELECT
  TO authenticated
  USING (is_published = true OR (SELECT private.is_admin()));

-- 4. client_galleries: replace FOR ALL with explicit action policies to eliminate overlap
DROP POLICY IF EXISTS "Admins manage client galleries" ON public.client_galleries;
DROP POLICY IF EXISTS "Customers view assigned shared galleries" ON public.client_galleries;

CREATE POLICY "View own shared gallery or admin views all"
  ON public.client_galleries FOR SELECT
  TO authenticated
  USING (
    (SELECT private.is_admin())
    OR (
      status IN ('shared', 'selection_submitted', 'completed')
      AND (
        customer_user_id = (SELECT auth.uid())
        OR lower(customer_email) = (SELECT private.current_user_email())
      )
    )
  );

CREATE POLICY "Admins insert client galleries"
  ON public.client_galleries FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins update client galleries"
  ON public.client_galleries FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins delete client galleries"
  ON public.client_galleries FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- 5. client_gallery_photos: replace FOR ALL with explicit action policies
DROP POLICY IF EXISTS "Admins manage client gallery photos" ON public.client_gallery_photos;
DROP POLICY IF EXISTS "Customers view photos in assigned galleries" ON public.client_gallery_photos;

CREATE POLICY "View assigned gallery photos or admin views all"
  ON public.client_gallery_photos FOR SELECT
  TO authenticated
  USING ((SELECT private.can_access_gallery(gallery_id)));

CREATE POLICY "Admins insert client gallery photos"
  ON public.client_gallery_photos FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins update client gallery photos"
  ON public.client_gallery_photos FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins delete client gallery photos"
  ON public.client_gallery_photos FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- 6. client_gallery_selections: single policy per action using initplan-safe helpers
DROP POLICY IF EXISTS "Admins manage gallery selections" ON public.client_gallery_selections;
DROP POLICY IF EXISTS "Customers view selections for assigned galleries" ON public.client_gallery_selections;
DROP POLICY IF EXISTS "Customers select photos in open assigned galleries" ON public.client_gallery_selections;
DROP POLICY IF EXISTS "Customers remove selections in open assigned galleries" ON public.client_gallery_selections;

CREATE OR REPLACE FUNCTION private.can_edit_gallery_selection(target_gallery_id uuid)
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
      AND g.status = 'shared'
      AND (
        g.customer_user_id = (SELECT auth.uid())
        OR lower(g.customer_email) = (SELECT private.current_user_email())
      )
  );
$$;

REVOKE ALL ON FUNCTION private.can_edit_gallery_selection(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.can_edit_gallery_selection(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION private.can_edit_gallery_selection(uuid) TO authenticated, service_role;

CREATE POLICY "View selections for assigned gallery or admin views all"
  ON public.client_gallery_selections FOR SELECT
  TO authenticated
  USING ((SELECT private.can_access_gallery(gallery_id)));

CREATE POLICY "Insert selection in open assigned gallery or admin"
  ON public.client_gallery_selections FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT private.is_admin())
    OR (
      user_id = (SELECT auth.uid())
      AND (SELECT private.can_edit_gallery_selection(gallery_id))
      AND EXISTS (
        SELECT 1
        FROM public.client_gallery_photos p
        WHERE p.id = photo_id
          AND p.gallery_id = gallery_id
      )
    )
  );

CREATE POLICY "Admins update gallery selections"
  ON public.client_gallery_selections FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Delete selection in open assigned gallery or admin"
  ON public.client_gallery_selections FOR DELETE
  TO authenticated
  USING (
    (SELECT private.is_admin())
    OR (SELECT private.can_edit_gallery_selection(gallery_id))
  );
