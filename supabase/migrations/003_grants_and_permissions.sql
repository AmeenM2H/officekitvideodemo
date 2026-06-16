-- Fix table privileges for Supabase roles (required for admin CRUD + setup scripts)

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.videos TO anon, authenticated, service_role;
GRANT SELECT ON public.question_mappings TO anon, authenticated, service_role;
GRANT SELECT ON public.profiles TO authenticated, service_role;

GRANT INSERT, UPDATE, DELETE ON public.videos TO authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.question_mappings TO authenticated, service_role;
GRANT INSERT, UPDATE ON public.profiles TO authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
