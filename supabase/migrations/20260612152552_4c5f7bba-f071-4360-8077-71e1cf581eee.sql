DROP POLICY IF EXISTS "Users can update their own pending submissions" ON public.community_submissions;
CREATE POLICY "Users can update their own pending submissions"
ON public.community_submissions
FOR UPDATE
USING (auth.uid() = user_id AND status = 'pending')
WITH CHECK (auth.uid() = user_id AND status = 'pending');