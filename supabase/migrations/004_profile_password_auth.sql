-- Profile-based admin auth with plain-text passwords (demo)
-- Run in Supabase SQL Editor

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '';

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '7 days'
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_profile_id ON public.admin_sessions(profile_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(lower(email));

-- Seed / fix default admin password
UPDATE public.profiles
SET password = 'OfficeKit@2026', role = 'admin'
WHERE lower(email) = 'admin@officekit.com' AND (password = '' OR password IS NULL);

INSERT INTO public.profiles (id, email, password, role)
SELECT id, email, 'OfficeKit@2026', 'admin'
FROM auth.users
WHERE lower(email) = 'admin@officekit.com'
ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      password = 'OfficeKit@2026',
      role = 'admin';

CREATE OR REPLACE FUNCTION public._verify_admin_session(p_token UUID)
RETURNS public.profiles
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT p.*
  FROM public.profiles p
  JOIN public.admin_sessions s ON s.profile_id = p.id
  WHERE s.token = p_token
    AND s.expires_at > NOW()
    AND p.role = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.admin_login(p_email TEXT, p_password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles;
  v_token UUID;
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE lower(email) = lower(trim(p_email))
    AND password = p_password
    AND role = 'admin';

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'Invalid email or password');
  END IF;

  INSERT INTO public.admin_sessions (profile_id)
  VALUES (v_profile.id)
  RETURNING token INTO v_token;

  RETURN json_build_object(
    'ok', true,
    'token', v_token,
    'profile', json_build_object(
      'id', v_profile.id,
      'email', v_profile.email,
      'role', v_profile.role
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_logout(p_token UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.admin_sessions WHERE token = p_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_profiles(p_token UUID)
RETURNS TABLE (
  id UUID,
  email TEXT,
  password TEXT,
  role TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT p.id, p.email, p.password, p.role, p.created_at, p.updated_at
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_create_profile(
  p_token UUID,
  p_email TEXT,
  p_password TEXT,
  p_role TEXT DEFAULT 'admin'
)
RETURNS TABLE (
  id UUID,
  email TEXT,
  password TEXT,
  role TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new public.profiles;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_role NOT IN ('admin', 'user') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;

  INSERT INTO public.profiles (email, password, role)
  VALUES (trim(p_email), p_password, p_role)
  RETURNING * INTO v_new;

  RETURN QUERY SELECT v_new.id, v_new.email, v_new.password, v_new.role, v_new.created_at, v_new.updated_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_profile(
  p_token UUID,
  p_profile_id UUID,
  p_email TEXT,
  p_password TEXT,
  p_role TEXT
)
RETURNS TABLE (
  id UUID,
  email TEXT,
  password TEXT,
  role TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated public.profiles;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_role NOT IN ('admin', 'user') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;

  UPDATE public.profiles
  SET
    email = trim(p_email),
    password = p_password,
    role = p_role,
    updated_at = NOW()
  WHERE id = p_profile_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  RETURN QUERY
  SELECT v_updated.id, v_updated.email, v_updated.password, v_updated.role, v_updated.created_at, v_updated.updated_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_profile(p_token UUID, p_profile_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin public.profiles;
BEGIN
  SELECT * INTO v_admin FROM public._verify_admin_session(p_token);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_admin.id = p_profile_id THEN
    RAISE EXCEPTION 'Cannot delete your own account';
  END IF;

  DELETE FROM public.profiles WHERE id = p_profile_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_videos(p_token UUID)
RETURNS SETOF public.videos
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT * FROM public.videos
  ORDER BY upload_date DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_question_mappings(p_token UUID)
RETURNS SETOF public.question_mappings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT * FROM public.question_mappings
  ORDER BY created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_insert_video(
  p_token UUID,
  p_title TEXT,
  p_category TEXT,
  p_subcategory TEXT,
  p_description TEXT,
  p_detailed_description TEXT,
  p_video_url TEXT,
  p_thumbnail TEXT,
  p_status TEXT,
  p_tags TEXT[],
  p_duration_min INT,
  p_questions TEXT[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_video_id UUID;
  v_question TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.videos (
    title, category, subcategory, description, detailed_description,
    video_url, thumbnail, status, tags, duration_min
  )
  VALUES (
    p_title, p_category, p_subcategory, p_description, p_detailed_description,
    p_video_url, p_thumbnail, p_status, COALESCE(p_tags, '{}'), COALESCE(p_duration_min, 5)
  )
  RETURNING id INTO v_video_id;

  FOREACH v_question IN ARRAY COALESCE(p_questions, '{}')
  LOOP
    IF trim(v_question) <> '' THEN
      INSERT INTO public.question_mappings (video_id, question)
      VALUES (v_video_id, trim(v_question));
    END IF;
  END LOOP;

  RETURN v_video_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_video(
  p_token UUID,
  p_video_id UUID,
  p_title TEXT,
  p_category TEXT,
  p_subcategory TEXT,
  p_description TEXT,
  p_detailed_description TEXT,
  p_video_url TEXT,
  p_thumbnail TEXT,
  p_status TEXT,
  p_tags TEXT[],
  p_duration_min INT,
  p_questions TEXT[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_question TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.videos
  SET
    title = p_title,
    category = p_category,
    subcategory = p_subcategory,
    description = p_description,
    detailed_description = p_detailed_description,
    video_url = p_video_url,
    thumbnail = p_thumbnail,
    status = p_status,
    tags = COALESCE(p_tags, '{}'),
    duration_min = COALESCE(p_duration_min, 5),
    edit_date = NOW(),
    updated_at = NOW()
  WHERE id = p_video_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Video not found';
  END IF;

  DELETE FROM public.question_mappings WHERE video_id = p_video_id;

  FOREACH v_question IN ARRAY COALESCE(p_questions, '{}')
  LOOP
    IF trim(v_question) <> '' THEN
      INSERT INTO public.question_mappings (video_id, question)
      VALUES (p_video_id, trim(v_question));
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_video(p_token UUID, p_video_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public._verify_admin_session(p_token)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  DELETE FROM public.videos WHERE id = p_video_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_login(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_logout(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_profile(UUID, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_profile(UUID, UUID, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_profile(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_videos(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_question_mappings(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_insert_video(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], INT, TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_video(UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], INT, TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_video(UUID, UUID) TO anon, authenticated;
