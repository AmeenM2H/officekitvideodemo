-- OfficeKit Video Guide - Initial Schema
-- Run against Supabase Postgres

-- Profiles table (extends auth.users with role)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Videos table
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  subcategory TEXT NOT NULL DEFAULT 'General',
  description TEXT NOT NULL DEFAULT '',
  detailed_description TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL,
  thumbnail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Published' CHECK (status IN ('Draft', 'Published')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  duration_min INTEGER NOT NULL DEFAULT 5,
  views INTEGER NOT NULL DEFAULT 0,
  helpful_count INTEGER NOT NULL DEFAULT 0,
  upload_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  edit_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Search question mappings
CREATE TABLE IF NOT EXISTS public.question_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_mappings_video_id ON public.question_mappings(video_id);
CREATE INDEX IF NOT EXISTS idx_question_mappings_question ON public.question_mappings USING gin(to_tsvector('english', question));
CREATE INDEX IF NOT EXISTS idx_videos_status ON public.videos(status);
CREATE INDEX IF NOT EXISTS idx_videos_title ON public.videos USING gin(to_tsvector('english', title || ' ' || description));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'role', 'user'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS videos_updated_at ON public.videos;
CREATE TRIGGER videos_updated_at
  BEFORE UPDATE ON public.videos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Helper: check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_mappings ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
CREATE POLICY "Admins can read all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

-- Videos policies: public read published, admin full access
DROP POLICY IF EXISTS "Anyone can read published videos" ON public.videos;
CREATE POLICY "Anyone can read published videos"
  ON public.videos FOR SELECT
  USING (status = 'Published');

DROP POLICY IF EXISTS "Admins can read all videos" ON public.videos;
CREATE POLICY "Admins can read all videos"
  ON public.videos FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert videos" ON public.videos;
CREATE POLICY "Admins can insert videos"
  ON public.videos FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update videos" ON public.videos;
CREATE POLICY "Admins can update videos"
  ON public.videos FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete videos" ON public.videos;
CREATE POLICY "Admins can delete videos"
  ON public.videos FOR DELETE
  USING (public.is_admin());

-- Question mappings policies
DROP POLICY IF EXISTS "Anyone can read questions for published videos" ON public.question_mappings;
CREATE POLICY "Anyone can read questions for published videos"
  ON public.question_mappings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.videos v
      WHERE v.id = video_id AND v.status = 'Published'
    )
  );

DROP POLICY IF EXISTS "Admins can read all questions" ON public.question_mappings;
CREATE POLICY "Admins can read all questions"
  ON public.question_mappings FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert questions" ON public.question_mappings;
CREATE POLICY "Admins can insert questions"
  ON public.question_mappings FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update questions" ON public.question_mappings;
CREATE POLICY "Admins can update questions"
  ON public.question_mappings FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete questions" ON public.question_mappings;
CREATE POLICY "Admins can delete questions"
  ON public.question_mappings FOR DELETE
  USING (public.is_admin());

-- Search function for full-text + fuzzy matching (fixed DISTINCT + ORDER BY)
CREATE OR REPLACE FUNCTION public.search_videos(search_query TEXT)
RETURNS SETOF public.videos AS $$
DECLARE
  q TEXT := lower(trim(search_query));
BEGIN
  IF q = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT v.*
  FROM public.videos v
  WHERE v.status = 'Published'
    AND v.id IN (
      SELECT DISTINCT v2.id
      FROM public.videos v2
      LEFT JOIN public.question_mappings qm ON qm.video_id = v2.id
      WHERE v2.status = 'Published'
        AND (
          lower(v2.title) LIKE '%' || q || '%'
          OR lower(v2.description) LIKE '%' || q || '%'
          OR lower(v2.detailed_description) LIKE '%' || q || '%'
          OR lower(v2.category) LIKE '%' || q || '%'
          OR lower(v2.subcategory) LIKE '%' || q || '%'
          OR lower(qm.question) LIKE '%' || q || '%'
          OR q LIKE '%' || lower(qm.question) || '%'
          OR EXISTS (
            SELECT 1 FROM unnest(v2.tags) t
            WHERE lower(t) LIKE '%' || q || '%'
          )
        )
    )
  ORDER BY
    CASE
      WHEN lower(v.title) = q THEN 0
      WHEN lower(v.title) LIKE q || '%' THEN 1
      WHEN lower(v.title) LIKE '%' || q || '%' THEN 2
      ELSE 3
    END,
    v.upload_date DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.search_videos(TEXT) TO anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.videos TO anon, authenticated;
GRANT SELECT ON public.question_mappings TO anon, authenticated;
-- Fix search function (DISTINCT + ORDER BY bug) and add suggestions RPC

CREATE OR REPLACE FUNCTION public.search_videos(search_query TEXT)
RETURNS SETOF public.videos AS $$
DECLARE
  q TEXT := lower(trim(search_query));
BEGIN
  IF q = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT v.*
  FROM public.videos v
  WHERE v.status = 'Published'
    AND v.id IN (
      SELECT DISTINCT v2.id
      FROM public.videos v2
      LEFT JOIN public.question_mappings qm ON qm.video_id = v2.id
      WHERE v2.status = 'Published'
        AND (
          lower(v2.title) LIKE '%' || q || '%'
          OR lower(v2.description) LIKE '%' || q || '%'
          OR lower(v2.detailed_description) LIKE '%' || q || '%'
          OR lower(v2.category) LIKE '%' || q || '%'
          OR lower(v2.subcategory) LIKE '%' || q || '%'
          OR lower(qm.question) LIKE '%' || q || '%'
          OR q LIKE '%' || lower(qm.question) || '%'
          OR EXISTS (
            SELECT 1 FROM unnest(v2.tags) t
            WHERE lower(t) LIKE '%' || q || '%'
          )
        )
    )
  ORDER BY
    CASE
      WHEN lower(v.title) = q THEN 0
      WHEN lower(v.title) LIKE q || '%' THEN 1
      WHEN lower(v.title) LIKE '%' || q || '%' THEN 2
      ELSE 3
    END,
    v.upload_date DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.search_videos(TEXT) TO anon, authenticated;

-- Live search suggestions (titles + questions)
CREATE OR REPLACE FUNCTION public.get_search_suggestions(partial_query TEXT, limit_count INT DEFAULT 8)
RETURNS TABLE (
  suggestion TEXT,
  video_id UUID,
  video_title TEXT,
  match_type TEXT
) AS $$
DECLARE
  q TEXT := lower(trim(partial_query));
BEGIN
  IF q = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  (
    SELECT qm.question AS suggestion, v.id AS video_id, v.title AS video_title, 'question'::TEXT AS match_type
    FROM public.question_mappings qm
    JOIN public.videos v ON v.id = qm.video_id AND v.status = 'Published'
    WHERE lower(qm.question) LIKE '%' || q || '%'
    LIMIT limit_count
  )
  UNION ALL
  (
    SELECT v.title AS suggestion, v.id AS video_id, v.title AS video_title, 'title'::TEXT AS match_type
    FROM public.videos v
    WHERE v.status = 'Published'
      AND lower(v.title) LIKE '%' || q || '%'
      AND NOT EXISTS (
        SELECT 1 FROM public.question_mappings qm
        WHERE qm.video_id = v.id AND lower(qm.question) LIKE '%' || q || '%'
      )
    LIMIT limit_count
  )
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_search_suggestions(TEXT, INT) TO anon, authenticated;

-- Allow anon to read published videos count (already covered by RLS)
-- Grant table access to anon role
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.videos TO anon, authenticated;
GRANT SELECT ON public.question_mappings TO anon, authenticated;
