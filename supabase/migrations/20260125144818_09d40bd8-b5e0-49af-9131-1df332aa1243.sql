-- Create a public view for community submissions that excludes user_id
-- This prevents exposing user IDs to anonymous users while still allowing them to view approved submissions

CREATE VIEW public.community_submissions_public
WITH (security_invoker = true)
AS
SELECT 
  cs.id, 
  cs.title, 
  cs.description, 
  cs.image_url, 
  cs.status, 
  cs.created_at, 
  cs.updated_at,
  p.username
FROM public.community_submissions cs
LEFT JOIN public.profiles p ON cs.user_id = p.user_id
WHERE cs.status = 'approved';

-- Grant SELECT on the view to anon and authenticated users
GRANT SELECT ON public.community_submissions_public TO anon, authenticated;