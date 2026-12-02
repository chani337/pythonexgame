-- =====================================================================
-- Rollback for 007_avatar_wardrobe.sql
-- =====================================================================

DROP VIEW IF EXISTS public.weekly_leaderboard_public;
DROP VIEW IF EXISTS public.language_leaderboard_public;
DROP VIEW IF EXISTS public.leaderboard_public;

CREATE VIEW public.leaderboard_public AS
  SELECT
    p.id,
    p.display_name,
    p.streak,
    p.solved_count,
    COALESCE(x.xp, 0) AS xp,
    p.title_id,
    p.name_color
  FROM public.profiles p
  LEFT JOIN public.user_xp x ON x.user_id = p.id
  WHERE p.hidden = false;

GRANT SELECT ON public.leaderboard_public TO anon, authenticated;

CREATE VIEW public.language_leaderboard_public AS
  SELECT
    pr.id,
    pr.display_name,
    pr.streak,
    p.language,
    COUNT(*)::int AS solved_count,
    SUM(public.problem_xp(p.type, p.difficulty))::int AS xp,
    COALESCE(MAX(x.xp), 0) AS total_xp,
    pr.title_id,
    pr.name_color
  FROM public.user_solved_problems s
  JOIN public.problems p  ON p.id  = s.problem_id
  JOIN public.profiles pr ON pr.id = s.user_id
  LEFT JOIN public.user_xp x ON x.user_id = pr.id
  WHERE pr.hidden = false
  GROUP BY pr.id, pr.display_name, pr.streak, p.language, pr.title_id, pr.name_color;

GRANT SELECT ON public.language_leaderboard_public TO anon, authenticated;

CREATE VIEW public.weekly_leaderboard_public AS
  SELECT
    pr.id,
    pr.display_name,
    pr.streak,
    COUNT(*)::int AS solved_count,
    SUM(public.problem_xp(p.type, p.difficulty))::int AS xp,
    COALESCE(MAX(x.xp), 0) AS total_xp,
    pr.title_id,
    pr.name_color
  FROM public.user_solved_problems s
  JOIN public.problems p  ON p.id = s.problem_id
  JOIN public.profiles pr ON pr.id = s.user_id
  LEFT JOIN public.user_xp x ON x.user_id = pr.id
  WHERE pr.hidden = false
    AND (s.solved_at AT TIME ZONE 'Asia/Seoul')
        >= date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul')
  GROUP BY pr.id, pr.display_name, pr.streak, pr.title_id, pr.name_color;

GRANT SELECT ON public.weekly_leaderboard_public TO anon, authenticated;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_avatar_json_size_chk,
  DROP COLUMN IF EXISTS avatar_wardrobe,
  DROP COLUMN IF EXISTS avatar_equipped;
