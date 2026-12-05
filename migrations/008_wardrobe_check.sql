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
  ('base_female', 'base', 0),
  ('base_male', 'base', 0),
  ('top_white_tee', 'top', 0),
  ('top_overfit_charcoal', 'top', 30),
  ('top_ringer_tee', 'top', 40),
  ('top_striped', 'top', 40),
  ('top_turtleneck_black', 'top', 60),
  ('top_offshoulder_knit', 'top', 70),
  ('top_cardigan', 'top', 80),
  ('top_cable_knit_ivory', 'top', 90),
  ('top_campus_vest', 'top', 100),
  ('top_argyle_vest', 'top', 110),
  ('top_hoodie_gray', 'top', 40),
  ('top_hoodie_pink', 'top', 50),
  ('top_sweat_navy', 'top', 60),
  ('top_zip_hoodie_gray', 'top', 70),
  ('top_oxford_blue', 'top', 80),
  ('top_ribbon_blouse', 'top', 100),
  ('top_check_shirt', 'top', 110),
  ('top_varsity', 'top', 130),
  ('top_fleece_cream', 'top', 140),
  ('top_ma1_khaki', 'top', 150),
  ('top_frog_coat', 'top', 150),
  ('top_blazer_charcoal', 'top', 170),
  ('top_puffer_black', 'top', 180),
  ('top_tweed_jacket', 'top', 190),
  ('top_leather_rider', 'top', 200),
  ('top_trench_beige', 'top', 220),
  ('top_wizard_robe', 'top', 220),
  ('top_space_suit', 'top', 300),
  ('top_cyber_jacket', 'top', 420),
  ('bot_denim_jeans', 'bottom', 30),
  ('bot_jogger_black', 'bottom', 40),
  ('bot_wide_light_denim', 'bottom', 60),
  ('bot_beige_chinos', 'bottom', 60),
  ('bot_black_denim', 'bottom', 70),
  ('bot_slacks_black', 'bottom', 80),
  ('bot_carpenter_white', 'bottom', 90),
  ('bot_overalls', 'bottom', 110),
  ('bot_cargo_khaki', 'bottom', 120),
  ('bot_space_pants', 'bottom', 180),
  ('bot_cyber_pants', 'bottom', 240),
  ('bot_blue_shorts', 'bottom', 0),
  ('bot_sweat_shorts_gray', 'bottom', 35),
  ('bot_bermuda_denim', 'bottom', 65),
  ('bot_tennis_skirt_black', 'bottom', 65),
  ('bot_denim_miniskirt', 'bottom', 70),
  ('bot_plaid_skirt', 'bottom', 80),
  ('bot_cargo_skirt_charcoal', 'bottom', 85),
  ('bot_long_skirt_ivory', 'bottom', 95),
  ('bot_tweed_skirt_pink', 'bottom', 110),
  ('shoe_sneakers_sky', 'shoes', 0),
  ('shoe_converse_red', 'shoes', 30),
  ('shoe_sneakers_pink', 'shoes', 40),
  ('shoe_white_minimal', 'shoes', 45),
  ('shoe_panda_low', 'shoes', 55),
  ('shoe_canvas_high_black', 'shoes', 60),
  ('shoe_german_army', 'shoes', 70),
  ('shoe_silver_runner', 'shoes', 80),
  ('shoe_loafers_brown', 'shoes', 60),
  ('shoe_maryjane_black', 'shoes', 70),
  ('shoe_derby_brown', 'shoes', 85),
  ('shoe_clog_ivory', 'shoes', 65),
  ('shoe_rainboots_yellow', 'shoes', 80),
  ('shoe_ugg_chestnut', 'shoes', 95),
  ('shoe_chelsea_black', 'shoes', 110),
  ('shoe_cyber_kicks', 'shoes', 180),
  ('hair_brown_bob', 'hair', 0),
  ('hair_f_hime', 'hair', 50),
  ('hair_f_ponytail', 'hair', 60),
  ('hair_f_bun', 'hair', 70),
  ('hair_f_orange_layer', 'hair', 90),
  ('hair_pink_wave', 'hair', 100),
  ('hair_f_twintail', 'hair', 110),
  ('hair_blonde_bob', 'hair', 120),
  ('hair_lavender_long', 'hair', 180),
  ('hair_black_short', 'hair', 0),
  ('hair_m_dandy', 'hair', 0),
  ('hair_choco_comma', 'hair', 50),
  ('hair_m_gail', 'hair', 70),
  ('hair_m_garma', 'hair', 80),
  ('hair_m_leaf', 'hair', 90),
  ('hair_m_shadow', 'hair', 110),
  ('hair_m_ivy', 'hair', 120),
  ('hair_m_wolf', 'hair', 130),
  ('hair_mint_wolf', 'hair', 140),
  ('hat_none', 'hat', 0),
  ('hat_cap_black', 'hat', 50),
  ('hat_cap_green', 'hat', 65),
  ('hat_cap_navy', 'hat', 70),
  ('hat_newsboy_brown', 'hat', 85),
  ('hat_short_beanie_charcoal', 'hat', 55),
  ('hat_beanie', 'hat', 60),
  ('hat_bucket_black', 'hat', 75),
  ('hat_crochet_ivory', 'hat', 85),
  ('hat_beret_black', 'hat', 85),
  ('hat_beret', 'hat', 90),
  ('hat_trooper_beige', 'hat', 120),
  ('hat_sprout', 'hat', 30),
  ('hat_ribbon', 'hat', 50),
  ('hat_pearl_headband', 'hat', 75),
  ('hat_frog_hood', 'hat', 110),
  ('hat_silver_headphone', 'hat', 150),
  ('hat_cat_headset', 'hat', 160),
  ('hat_wizard', 'hat', 200),
  ('hat_space_helmet', 'hat', 240),
  ('hat_crown', 'hat', 450),
  ('face_none', 'face', 0),
  ('face_round_glasses', 'face', 50),
  ('face_geek_silver', 'face', 65),
  ('face_horn_glasses', 'face', 70),
  ('face_tint_amber', 'face', 95),
  ('face_sunglasses', 'face', 120),
  ('face_cyber_visor', 'face', 200),
  ('face_blush', 'face', 20),
  ('face_bandaid', 'face', 30),
  ('face_mask_black', 'face', 40),
  ('face_muffler_red', 'face', 85),
  ('face_muffler_check', 'face', 95),
  ('hand_none', 'hand', 0),
  ('hand_ecobag_ivory', 'hand', 60),
  ('hand_backpack_charcoal', 'hand', 80),
  ('hand_crossbag_black', 'hand', 95),
  ('hand_ribbon_bag_silver', 'hand', 110),
  ('hand_coffee', 'hand', 50),
  ('hand_matcha_latte', 'hand', 60),
  ('hand_bungeoppang', 'hand', 70),
  ('hand_books', 'hand', 75),
  ('hand_camera_retro', 'hand', 110),
  ('hand_laptop', 'hand', 110),
  ('hand_keyboard', 'hand', 140),
  ('hand_wand', 'hand', 200),
  ('hand_sword', 'hand', 350),
  ('expr_smile', 'expr', 0),
  ('expr_happy', 'expr', 0),
  ('expr_star', 'expr', 30),
  ('expr_wink', 'expr', 40),
  ('expr_sweat', 'expr', 45),
  ('expr_cat', 'expr', 50),
  ('expr_sleepy', 'expr', 60),
  ('expr_smirk', 'expr', 70),
  ('expr_cool', 'expr', 80),
  ('expr_heart', 'expr', 120),
  ('bg_cream', 'bg', 0),
  ('bg_fitting_room', 'bg', 40),
  ('bg_photobooth', 'bg', 50),
  ('bg_sky', 'bg', 60),
  ('bg_sakura', 'bg', 120),
  ('bg_mint_room', 'bg', 150),
  ('bg_sunset', 'bg', 180),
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
