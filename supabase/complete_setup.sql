-- Run this in Supabase → SQL Editor if admin login or video upload fails.
-- Then also run: supabase/migrations/004_profile_password_auth.sql
-- Safe to run multiple times.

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

-- Add password column and seed default admin
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '';

UPDATE public.profiles
SET password = 'OfficeKit@2026', role = 'admin'
WHERE lower(email) = 'admin@officekit.com';

INSERT INTO public.profiles (id, email, password, role)
SELECT id, email, 'OfficeKit@2026', 'admin'
FROM auth.users
WHERE lower(email) = 'admin@officekit.com'
ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      password = 'OfficeKit@2026',
      role = 'admin';
