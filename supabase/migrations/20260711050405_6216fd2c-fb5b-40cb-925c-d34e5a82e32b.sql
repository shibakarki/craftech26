
-- Likes
CREATE TABLE public.community_submission_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.community_submissions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (submission_id, user_id)
);

GRANT SELECT ON public.community_submission_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.community_submission_likes TO authenticated;
GRANT ALL ON public.community_submission_likes TO service_role;

ALTER TABLE public.community_submission_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view likes"
  ON public.community_submission_likes FOR SELECT
  USING (true);

CREATE POLICY "Users can like as themselves"
  ON public.community_submission_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own like"
  ON public.community_submission_likes FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX community_submission_likes_submission_idx
  ON public.community_submission_likes (submission_id);

-- Comments
CREATE TABLE public.community_submission_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.community_submissions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  parent_id uuid REFERENCES public.community_submission_comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.community_submission_comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_submission_comments TO authenticated;
GRANT ALL ON public.community_submission_comments TO service_role;

ALTER TABLE public.community_submission_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view submission comments"
  ON public.community_submission_comments FOR SELECT
  USING (true);

CREATE POLICY "Users can comment as themselves"
  ON public.community_submission_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can edit their own comment"
  ON public.community_submission_comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users or admins can delete comments"
  ON public.community_submission_comments FOR DELETE
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE INDEX community_submission_comments_submission_idx
  ON public.community_submission_comments (submission_id);

CREATE TRIGGER community_submission_comments_updated_at
  BEFORE UPDATE ON public.community_submission_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Public comments view with username lookup
CREATE OR REPLACE VIEW public.community_submission_comments_with_usernames
WITH (security_invoker = true)
AS
SELECT c.id, c.submission_id, c.parent_id, c.content, c.created_at, c.updated_at,
       c.user_id, p.username
FROM public.community_submission_comments c
LEFT JOIN public.profiles p ON p.user_id = c.user_id;

GRANT SELECT ON public.community_submission_comments_with_usernames TO anon, authenticated;
