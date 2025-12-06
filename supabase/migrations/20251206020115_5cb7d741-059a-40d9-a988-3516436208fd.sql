-- Add parent_id for nested replies
ALTER TABLE public.comments 
ADD COLUMN parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE;

-- Create index for faster reply lookups
CREATE INDEX idx_comments_parent_id ON public.comments(parent_id);

-- Drop old view and create new one with username
DROP VIEW IF EXISTS public.comments_public;

CREATE VIEW public.comments_with_usernames AS
SELECT 
  c.id,
  c.build_id,
  c.content,
  c.parent_id,
  c.created_at,
  c.updated_at,
  p.username
FROM public.comments c
LEFT JOIN public.profiles p ON c.user_id = p.user_id;