-- Fix 1: Restrict comment_likes visibility to protect user privacy
-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "Anyone can view comment likes" ON public.comment_likes;

-- Users can only view their own likes (to check if they liked a comment)
CREATE POLICY "Users can view their own likes"
ON public.comment_likes
FOR SELECT
USING (auth.uid() = user_id);

-- Create a view for public like counts without exposing user_ids
CREATE OR REPLACE VIEW public.comment_like_counts AS
SELECT comment_id, COUNT(*) as like_count
FROM public.comment_likes
GROUP BY comment_id;

-- Grant SELECT on the view to authenticated and anon users
GRANT SELECT ON public.comment_like_counts TO authenticated, anon;

-- Fix 2: Add database-level input validation constraints

-- Comments: limit content length
ALTER TABLE public.comments 
ADD CONSTRAINT comments_content_length 
CHECK (char_length(content) > 0 AND char_length(content) <= 2000);

-- Builds: limit title and description length
ALTER TABLE public.builds 
ADD CONSTRAINT builds_title_length 
CHECK (char_length(title) > 0 AND char_length(title) <= 200);

ALTER TABLE public.builds 
ADD CONSTRAINT builds_description_length 
CHECK (description IS NULL OR char_length(description) <= 5000);

-- Community submissions: limit title and description length
ALTER TABLE public.community_submissions 
ADD CONSTRAINT community_submissions_title_length 
CHECK (char_length(title) > 0 AND char_length(title) <= 200);

ALTER TABLE public.community_submissions 
ADD CONSTRAINT community_submissions_description_length 
CHECK (description IS NULL OR char_length(description) <= 2000);

-- Profiles: limit username length
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_username_length 
CHECK (char_length(username) > 0 AND char_length(username) <= 50);

-- YouTube URL validation function
CREATE OR REPLACE FUNCTION public.is_valid_youtube_url(url TEXT) 
RETURNS BOOLEAN 
LANGUAGE plpgsql 
IMMUTABLE
SET search_path = public
AS $$
BEGIN
  RETURN url IS NULL OR url ~* '^https?://(www\.)?(youtube\.com|youtu\.be)/';
END;
$$;

-- Add YouTube URL constraint to builds
ALTER TABLE public.builds 
ADD CONSTRAINT builds_valid_youtube_url 
CHECK (is_valid_youtube_url(youtube_link));