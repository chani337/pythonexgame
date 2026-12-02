-- =====================================================================
-- 007 — Character Avatar Wardrobe Cloud Sync & Public Ranking Showcase
-- =====================================================================
-- Requires 004 (public.profiles cosmetics & leaderboard views). Safe to re-run.
--
-- Stores each user's unlocked wardrobe + presets (`avatar_wardrobe`) on
-- `public.profiles` (private to the owner via profiles RLS) and exposes only
-- the currently worn outfit (`avatar_equipped`) on the public ranking views
-- so every student's custom-dressed chibi character appears in the ranking
-- and outfit inspect modal.
-- =====================================================================

-- ---------------------------------------------------------------------
-- STEP 1 — columns on public.profiles
-- ---------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_equipped JSONB,
  ADD COLUMN IF NOT EXISTS avatar_wardrobe JSONB;

-- Bound payload size so a crafted client request cannot store megabytes of JSON.
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_avatar_json_size_chk;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_avatar_json_size_chk CHECK (
    (avatar_equipped IS NULL OR (jsonb_typeof(avatar_equipped) = 'object' AND octet_length(avatar_equipped::text) <= 1024))
    AND (avatar_wardrobe IS NULL OR (jsonb_typeof(avatar_wardrobe) = 'object' AND octet_length(avatar_wardrobe::text) <= 16384))
  );

-- ---------------------------------------------------------------------
-- STEP 2 — expose `avatar_equipped` at the end of public ranking views
-- ---------------------------------------------------------------------

CREATE OR REPLACE VIEW public.leaderboard_public AS
  SELECT
    p.id,
    p.display_name,
    p.streak,
    p.solved_count,
    COALESCE(x.xp, 0) AS xp,
    p.title_id,
    p.name_color,
    p.avatar_equipped
  FROM public.profiles p
  LEFT JOIN public.user_xp x ON x.user_id = p.id
  WHERE p.hidden = false;

GRANT SELECT ON public.leaderboard_public TO anon, authenticated;

CREATE OR REPLACE VIEW public.language_leaderboard_public AS
  SELECT
    pr.id,
    pr.display_name,
    pr.streak,
    p.language,
    COUNT(*)::int AS solved_count,
    SUM(public.problem_xp(p.type, p.difficulty))::int AS xp,
    COALESCE(MAX(x.xp), 0) AS total_xp,
    pr.title_id,
    pr.name_color,
    pr.avatar_equipped
  FROM public.user_solved_problems s
  JOIN public.problems p  ON p.id  = s.problem_id
  JOIN public.profiles pr ON pr.id = s.user_id
  LEFT JOIN public.user_xp x ON x.user_id = pr.id
  WHERE pr.hidden = false
  GROUP BY pr.id, pr.display_name, pr.streak, p.language, pr.title_id, pr.name_color, pr.avatar_equipped;

GRANT SELECT ON public.language_leaderboard_public TO anon, authenticated;

CREATE OR REPLACE VIEW public.weekly_leaderboard_public AS
  SELECT
    pr.id,
    pr.display_name,
    pr.streak,
    COUNT(*)::int AS solved_count,
    SUM(public.problem_xp(p.type, p.difficulty))::int AS xp,
    COALESCE(MAX(x.xp), 0) AS total_xp,
    pr.title_id,
    pr.name_color,
    pr.avatar_equipped
  FROM public.user_solved_problems s
  JOIN public.problems p  ON p.id = s.problem_id
  JOIN public.profiles pr ON pr.id = s.user_id
  LEFT JOIN public.user_xp x ON x.user_id = pr.id
  WHERE pr.hidden = false
    AND (s.solved_at AT TIME ZONE 'Asia/Seoul')
        >= date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul')
  GROUP BY pr.id, pr.display_name, pr.streak, pr.title_id, pr.name_color, pr.avatar_equipped;

GRANT SELECT ON public.weekly_leaderboard_public TO anon, authenticated;
