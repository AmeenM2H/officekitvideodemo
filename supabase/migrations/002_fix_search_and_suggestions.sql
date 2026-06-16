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

-- Table privileges for API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.videos TO anon, authenticated, service_role;
GRANT SELECT ON public.question_mappings TO anon, authenticated, service_role;
GRANT SELECT ON public.profiles TO authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.videos TO authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.question_mappings TO authenticated, service_role;
GRANT INSERT, UPDATE ON public.profiles TO authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
