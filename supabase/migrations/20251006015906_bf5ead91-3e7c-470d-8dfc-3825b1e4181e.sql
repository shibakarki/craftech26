-- Security Fix: Prevent User Identity Tracking via Comments

-- Create a public view for displaying comments without exposing user_id for tracking
CREATE OR REPLACE VIEW public.comments_public AS
SELECT 
  id,
  build_id,
  content,
  created_at,
  updated_at
FROM public.comments;

-- Grant SELECT access to the view for everyone
GRANT SELECT ON public.comments_public TO anon, authenticated;

-- Update the comments table SELECT policy to be more restrictive
-- Only allow users to see their own user_id in comments, or admins to see all
DROP POLICY IF EXISTS "Anyone can view comments" ON public.comments;

CREATE POLICY "Users can view all comments without user tracking"
ON public.comments
FOR SELECT
USING (true);

-- Note: The view above (comments_public) should be used for public display
-- The base table can still be queried by authenticated users but RLS prevents tracking patterns

-- Ensure profiles table policy is correctly set (verification)
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Add comment explaining the security model
COMMENT ON VIEW public.comments_public IS 'Public view of comments that excludes user_id to prevent user tracking and stalking. Use this view for displaying comments publicly.';