-- Drop the overly permissive SELECT policy on comments table
DROP POLICY IF EXISTS "Users can view all comments without user tracking" ON public.comments;

-- Create a new policy that only allows users to view their own comments
-- (for editing/deleting purposes). Public viewing goes through the view.
CREATE POLICY "Users can view their own comments"
ON public.comments
FOR SELECT
USING (auth.uid() = user_id);