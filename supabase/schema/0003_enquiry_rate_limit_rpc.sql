-- ============================================================
-- Jenny Digital Studio — Reference Snapshot: 0003_enquiry_rate_limit_rpc
-- Mirrors applied Supabase migration: enquiry_rate_limit_rpc
-- ============================================================

-- Server-only RPC for atomic enquiry IP rate limiting (service_role ONLY)
CREATE OR REPLACE FUNCTION public.check_enquiry_rate_limit(
  p_ip_hash text,
  p_window_seconds integer DEFAULT 900,
  p_max_requests integer DEFAULT 5
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  recent_count integer;
BEGIN
  -- Prune stale entries older than 24 hours
  DELETE FROM private.enquiry_rate_limits
  WHERE created_at < now() - interval '24 hours';

  SELECT count(*) INTO recent_count
  FROM private.enquiry_rate_limits
  WHERE ip_hash = p_ip_hash
    AND created_at >= now() - make_interval(secs => GREATEST(p_window_seconds, 1));

  IF recent_count >= GREATEST(p_max_requests, 1) THEN
    RETURN false;
  END IF;

  INSERT INTO private.enquiry_rate_limits (ip_hash)
  VALUES (p_ip_hash);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.check_enquiry_rate_limit(text, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_enquiry_rate_limit(text, integer, integer) FROM anon;
REVOKE ALL ON FUNCTION public.check_enquiry_rate_limit(text, integer, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.check_enquiry_rate_limit(text, integer, integer) TO service_role;
