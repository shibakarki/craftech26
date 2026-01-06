-- Fix the SECURITY DEFINER view issue by recreating with SECURITY INVOKER
DROP VIEW IF EXISTS public.comment_like_counts;

CREATE VIEW public.comment_like_counts 
WITH (security_invoker = true)
AS
SELECT comment_id, COUNT(*) as like_count
FROM public.comment_likes
GROUP BY comment_id;

-- Re-grant SELECT on the view
GRANT SELECT ON public.comment_like_counts TO authenticated, anon;