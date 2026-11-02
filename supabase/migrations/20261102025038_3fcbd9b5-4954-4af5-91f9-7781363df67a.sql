DROP POLICY IF EXISTS "Authenticated users can create submissions" ON public.community_submissions;
CREATE POLICY "Authenticated users can create submissions"
ON public.community_submissions FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Users can update their own pending submissions" ON public.community_submissions;
CREATE POLICY "Users can update their own pending submissions"
ON public.community_submissions FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND status = 'pending')
WITH CHECK (auth.uid() = user_id AND status = 'pending');