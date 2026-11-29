-- =====================================================================
-- 006 — A log of saves that failed in the browser
-- =====================================================================
-- Requires 002 (is_admin). Safe to re-run.
--
-- From October to November every live solve save was refused (an upsert
-- that needed an UPDATE grant), and nobody knew: the error only reached the
-- student's browser console. The browser now reports such failures here,
-- and the admin dashboard shows how many there were.
--
-- Write-only for clients, through log_client_error() -- rate limited, sizes
-- capped, rows kept 30 days. Only the admin reads, through
-- admin_client_error_summary().
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.client_errors (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID,
  kind       TEXT NOT NULL CHECK (char_length(kind) BETWEEN 1 AND 40),
  detail     TEXT CHECK (char_length(detail) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS client_errors_created ON public.client_errors (created_at);
CREATE INDEX IF NOT EXISTS client_errors_user ON public.client_errors (user_id, created_at);

ALTER TABLE public.client_errors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.client_errors FROM anon, authenticated;
GRANT ALL ON public.client_errors TO service_role;
REVOKE ALL ON SEQUENCE public.client_errors_id_seq FROM anon, authenticated;

-- At most ten reports a minute per account; older than 30 days are dropped.
CREATE OR REPLACE FUNCTION public.log_client_error(p_kind TEXT, p_detail TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL OR btrim(COALESCE(p_kind, '')) = '' THEN
    RETURN;
  END IF;
  IF (SELECT COUNT(*) FROM public.client_errors
      WHERE user_id = v_uid AND created_at > NOW() - INTERVAL '1 minute') >= 10 THEN
    RETURN;
  END IF;
  DELETE FROM public.client_errors WHERE created_at < NOW() - INTERVAL '30 days';
  INSERT INTO public.client_errors (user_id, kind, detail)
  VALUES (v_uid, left(btrim(p_kind), 40), left(p_detail, 500));
END;
$$;

REVOKE ALL ON FUNCTION public.log_client_error(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_client_error(TEXT, TEXT) TO authenticated;

-- Per kind over the last p_days: how many, how many accounts, when last,
-- and the latest message.
CREATE OR REPLACE FUNCTION public.admin_client_error_summary(p_days INT DEFAULT 7)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'pyquests_admin_only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'kind', kind, 'count', n, 'users', users, 'last_at', last_at, 'detail', detail
    ) ORDER BY n DESC)
    FROM (
      SELECT e.kind,
             COUNT(*)::int AS n,
             COUNT(DISTINCT e.user_id)::int AS users,
             MAX(e.created_at) AS last_at,
             (SELECT d.detail FROM public.client_errors d
              WHERE d.kind = e.kind ORDER BY d.created_at DESC LIMIT 1) AS detail
      FROM public.client_errors e
      WHERE e.created_at > NOW() - make_interval(days => GREATEST(p_days, 1))
      GROUP BY e.kind
    ) s
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_client_error_summary(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_client_error_summary(INT) TO authenticated;
