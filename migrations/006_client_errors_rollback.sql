-- 006 rollback: remove the browser error log.
DROP FUNCTION IF EXISTS public.admin_client_error_summary(INT);
DROP FUNCTION IF EXISTS public.log_client_error(TEXT, TEXT);
DROP TABLE IF EXISTS public.client_errors;
