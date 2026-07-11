
CREATE OR REPLACE VIEW public.community_submission_stats
WITH (security_invoker = true)
AS
SELECT
  s.id AS submission_id,
  COALESCE(l.like_count, 0) AS like_count,
  COALESCE(c.comment_count, 0) AS comment_count
FROM public.community_submissions s
LEFT JOIN (
  SELECT submission_id, COUNT(*)::int AS like_count
  FROM public.community_submission_likes
  GROUP BY submission_id
) l ON l.submission_id = s.id
LEFT JOIN (
  SELECT submission_id, COUNT(*)::int AS comment_count
  FROM public.community_submission_comments
  GROUP BY submission_id
) c ON c.submission_id = s.id;

GRANT SELECT ON public.community_submission_stats TO anon, authenticated;
