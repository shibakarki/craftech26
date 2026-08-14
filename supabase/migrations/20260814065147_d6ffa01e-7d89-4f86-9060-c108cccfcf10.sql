-- 1. Scope comment visibility to approved submissions / owners / admins
DROP POLICY IF EXISTS "Anyone can view submission comments" ON public.community_submission_comments;
CREATE POLICY "Comments on approved submissions are visible"
ON public.community_submission_comments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.community_submissions s
    WHERE s.id = community_submission_comments.submission_id
      AND (
        s.status = 'approved'
        OR s.user_id = auth.uid()
        OR has_role(auth.uid(), 'admin'::app_role)
      )
  )
  OR auth.uid() = community_submission_comments.user_id
);

-- 2. Scope like visibility the same way
DROP POLICY IF EXISTS "Anyone can view likes" ON public.community_submission_likes;
CREATE POLICY "Likes on approved submissions are visible"
ON public.community_submission_likes
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.community_submissions s
    WHERE s.id = community_submission_likes.submission_id
      AND (
        s.status = 'approved'
        OR s.user_id = auth.uid()
        OR has_role(auth.uid(), 'admin'::app_role)
      )
  )
  OR auth.uid() = community_submission_likes.user_id
);

-- 3. Prevent non-admins from changing submission status (self-approval)
CREATE OR REPLACE FUNCTION public.prevent_submission_status_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only admins can change submission status';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_submission_status_escalation ON public.community_submissions;
CREATE TRIGGER trg_prevent_submission_status_escalation
BEFORE UPDATE ON public.community_submissions
FOR EACH ROW EXECUTE FUNCTION public.prevent_submission_status_escalation();