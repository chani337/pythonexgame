-- =====================================================================
-- 009 — Admin member lookup
-- =====================================================================
-- Requires 002 (is_admin) and 003 (user_xp).
--
-- The admin dashboard's member list and the admin-only block in the
-- character info modal read the sign-in account (Google email), sign-up
-- date and solve totals from here. profiles.email and auth.users are not
-- readable by clients, so this is SECURITY DEFINER and refuses anyone but
-- an admin -- same pattern as admin_client_error_summary() in 006.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.admin_user_list()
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
      'id', p.id,
      'display_name', p.display_name,
      'email', COALESCE(u.email, p.email),
      'providers', COALESCE(u.raw_app_meta_data->'providers', '[]'::jsonb),
      'created_at', COALESCE(u.created_at, p.created_at),
      'last_sign_in_at', u.last_sign_in_at,
      'solved_count', COALESCE(s.n, 0),
      'xp', COALESCE(x.xp, 0),
      'streak', COALESCE(p.streak, 0),
      'hidden', p.hidden
    ) ORDER BY COALESCE(u.created_at, p.created_at) DESC)
    FROM public.profiles p
    LEFT JOIN auth.users u ON u.id = p.id
    LEFT JOIN (
      SELECT user_id, COUNT(*)::int AS n
      FROM public.user_solved_problems
      GROUP BY user_id
    ) s ON s.user_id = p.id
    LEFT JOIN public.user_xp x ON x.user_id = p.id
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_user_list() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_user_list() TO authenticated;

-- Confirm: as the admin in the app this returns every member; from the SQL
-- editor is_admin() is false (no auth.uid()), so test it from the app.
