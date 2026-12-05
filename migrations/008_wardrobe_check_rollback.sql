-- Rollback for 008_wardrobe_check.sql
DROP TRIGGER IF EXISTS profiles_check_wardrobe ON public.profiles;
DROP FUNCTION IF EXISTS public.check_profile_wardrobe();
DROP TABLE IF EXISTS public.wardrobe_items;
