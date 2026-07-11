
DROP POLICY IF EXISTS "Anyone can insert build views" ON public.build_views;
CREATE POLICY "Anyone can insert build views"
ON public.build_views
FOR INSERT
WITH CHECK (viewer_id IS NULL OR viewer_id = auth.uid());

DROP POLICY IF EXISTS "Anyone can insert build downloads" ON public.build_downloads;
CREATE POLICY "Anyone can insert build downloads"
ON public.build_downloads
FOR INSERT
WITH CHECK (user_id IS NULL OR user_id = auth.uid());
