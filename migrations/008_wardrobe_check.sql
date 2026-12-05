-- =====================================================================
-- 008 — Server-side check for avatar wardrobe purchases
-- =====================================================================
-- Requires 004 (user_total_xp) and 007 (profiles.avatar_equipped /
-- avatar_wardrobe). Safe to re-run.
--
-- 007 let the client write avatar_equipped / avatar_wardrobe with no check,
-- so a 0-XP account could PATCH its profile and wear the 450-XP crown on
-- every ranking. Titles and name colors (004) are already checked by a
-- trigger; this does the same for the wardrobe:
--
--   * the summed price of avatar_wardrobe.ownedIds must not exceed the
--     account's earned XP (the same XP the ranking shows), and
--   * every item in avatar_equipped must be free or in ownedIds.
--
-- Prices live in public.wardrobe_items, a mirror of WARDROBE_ITEMS in
-- src/utils/petWardrobe.ts (tests/wardrobe-sql.test.ts keeps them equal).
-- Unknown ids in ownedIds cost nothing and grant nothing; unknown ids in
-- avatar_equipped are refused.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.wardrobe_items (
  id    TEXT PRIMARY KEY,
  slot  TEXT NOT NULL,
  price INT  NOT NULL CHECK (price >= 0)
);

ALTER TABLE public.wardrobe_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wardrobe_items FROM anon, authenticated;
GRANT SELECT ON public.wardrobe_items TO anon, authenticated;
DROP POLICY IF EXISTS "wardrobe_items_select_public" ON public.wardrobe_items;
CREATE POLICY "wardrobe_items_select_public" ON public.wardrobe_items FOR SELECT USING (true);

INSERT INTO public.wardrobe_items (id, slot, price) VALUES
  ('top_white_tee', 'top', 0),
  ('top_striped', 'top', 30),
  ('top_hoodie_gray', 'top', 40),
  ('top_hoodie_pink', 'top', 50),
  ('top_sweat_navy', 'top', 60),
  ('top_cardigan', 'top', 80),
  ('top_campus_vest', 'top', 100),
  ('top_check_shirt', 'top', 110),
  ('top_varsity', 'top', 130),
  ('top_frog_coat', 'top', 150),
  ('top_wizard_robe', 'top', 220),
  ('top_space_suit', 'top', 300),
  ('top_cyber_jacket', 'top', 420),
  ('bot_blue_shorts', 'bottom', 0),
  ('bot_denim_jeans', 'bottom', 30),
  ('bot_jogger_black', 'bottom', 40),
  ('bot_beige_chinos', 'bottom', 60),
  ('bot_plaid_skirt', 'bottom', 80),
  ('bot_overalls', 'bottom', 110),
  ('bot_cargo_khaki', 'bottom', 120),
  ('bot_space_pants', 'bottom', 180),
  ('bot_cyber_pants', 'bottom', 240),
  ('shoe_sneakers_sky', 'shoes', 0),
  ('shoe_converse_red', 'shoes', 30),
  ('shoe_sneakers_pink', 'shoes', 40),
  ('shoe_loafers_brown', 'shoes', 60),
  ('shoe_rainboots_yellow', 'shoes', 80),
  ('shoe_cyber_kicks', 'shoes', 180),
  ('hair_brown_bob', 'hair', 0),
  ('hair_black_short', 'hair', 0),
  ('hair_choco_comma', 'hair', 50),
  ('hair_pink_wave', 'hair', 100),
  ('hair_blonde_bob', 'hair', 120),
  ('hair_mint_wolf', 'hair', 140),
  ('hair_lavender_long', 'hair', 180),
  ('expr_smile', 'expr', 0),
  ('expr_happy', 'expr', 0),
  ('expr_star', 'expr', 30),
  ('expr_wink', 'expr', 40),
  ('expr_cat', 'expr', 50),
  ('expr_sleepy', 'expr', 60),
  ('expr_cool', 'expr', 80),
  ('expr_heart', 'expr', 120),
  ('hat_none', 'hat', 0),
  ('hat_sprout', 'hat', 30),
  ('hat_ribbon', 'hat', 50),
  ('hat_beanie', 'hat', 60),
  ('hat_cap_navy', 'hat', 70),
  ('hat_beret', 'hat', 90),
  ('hat_frog_hood', 'hat', 110),
  ('hat_cat_headset', 'hat', 160),
  ('hat_wizard', 'hat', 200),
  ('hat_space_helmet', 'hat', 240),
  ('hat_crown', 'hat', 450),
  ('face_none', 'face', 0),
  ('face_blush', 'face', 20),
  ('face_bandaid', 'face', 30),
  ('face_round_glasses', 'face', 50),
  ('face_horn_glasses', 'face', 70),
  ('face_sunglasses', 'face', 120),
  ('face_cyber_visor', 'face', 200),
  ('hand_none', 'hand', 0),
  ('hand_coffee', 'hand', 50),
  ('hand_bungeoppang', 'hand', 70),
  ('hand_laptop', 'hand', 110),
  ('hand_keyboard', 'hand', 140),
  ('hand_wand', 'hand', 200),
  ('hand_sword', 'hand', 350),
  ('bg_cream', 'bg', 0),
  ('bg_sky', 'bg', 60),
  ('bg_sakura', 'bg', 120),
  ('bg_mint_room', 'bg', 150),
  ('bg_galaxy', 'bg', 220)
ON CONFLICT (id) DO UPDATE SET slot = EXCLUDED.slot, price = EXCLUDED.price;

-- Not SECURITY DEFINER, like check_profile_cosmetics: current_user has to be
-- the caller's role so the SQL editor and service_role are not checked.
CREATE OR REPLACE FUNCTION public.check_profile_wardrobe()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_owned TEXT[];
  v_spent INT;
  v_xp    INT;
  v_item  TEXT;
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.avatar_wardrobe IS NOT DISTINCT FROM OLD.avatar_wardrobe
     AND NEW.avatar_equipped IS NOT DISTINCT FROM OLD.avatar_equipped THEN
    RETURN NEW;
  END IF;

  v_owned := ARRAY(
    SELECT jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(NEW.avatar_wardrobe -> 'ownedIds') = 'array'
           THEN NEW.avatar_wardrobe -> 'ownedIds' ELSE '[]'::jsonb END)
  );

  SELECT COALESCE(SUM(w.price), 0) INTO v_spent
    FROM public.wardrobe_items w
   WHERE w.id = ANY (v_owned);
  v_xp := public.user_total_xp(NEW.id);
  IF v_spent > v_xp THEN
    RAISE EXCEPTION 'pyquests_locked_cosmetic: wardrobe costs % XP, have %', v_spent, v_xp
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.avatar_equipped IS NOT NULL THEN
    FOR v_item IN SELECT value FROM jsonb_each_text(NEW.avatar_equipped) LOOP
      IF NOT EXISTS (
        SELECT 1 FROM public.wardrobe_items w
         WHERE w.id = v_item AND (w.price = 0 OR w.id = ANY (v_owned))
      ) THEN
        RAISE EXCEPTION 'pyquests_locked_cosmetic: item "%" is not owned', v_item
          USING ERRCODE = 'check_violation';
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_check_wardrobe ON public.profiles;
CREATE TRIGGER profiles_check_wardrobe
  BEFORE INSERT OR UPDATE OF avatar_wardrobe, avatar_equipped ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.check_profile_wardrobe();

-- Outfits saved before this check existed: anything the account's XP doesn't
-- cover goes back to the default outfit (the wardrobe JSON is kept, so the
-- next sync from the student's browser re-checks it against current XP).
UPDATE public.profiles p
   SET avatar_equipped = NULL
 WHERE p.avatar_equipped IS NOT NULL
   AND (
     (SELECT COALESCE(SUM(w.price), 0) FROM public.wardrobe_items w
       WHERE w.id IN (SELECT jsonb_array_elements_text(
               CASE WHEN jsonb_typeof(p.avatar_wardrobe -> 'ownedIds') = 'array'
                    THEN p.avatar_wardrobe -> 'ownedIds' ELSE '[]'::jsonb END)))
       > public.user_total_xp(p.id)
     OR EXISTS (
       SELECT 1 FROM jsonb_each_text(p.avatar_equipped) e
        WHERE NOT EXISTS (
          SELECT 1 FROM public.wardrobe_items w
           WHERE w.id = e.value
             AND (w.price = 0 OR w.id IN (SELECT jsonb_array_elements_text(
                    CASE WHEN jsonb_typeof(p.avatar_wardrobe -> 'ownedIds') = 'array'
                         THEN p.avatar_wardrobe -> 'ownedIds' ELSE '[]'::jsonb END))))
     )
   );

-- 확인: 아이템 수와 트리거
SELECT (SELECT COUNT(*) FROM public.wardrobe_items) AS 아이템수,
       (SELECT COUNT(*) FROM pg_trigger WHERE tgname = 'profiles_check_wardrobe') AS 트리거;
