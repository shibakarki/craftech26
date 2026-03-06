
-- Build view tracking
CREATE TABLE public.build_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id uuid NOT NULL REFERENCES public.builds(id) ON DELETE CASCADE,
  viewer_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.build_views ENABLE ROW LEVEL SECURITY;

-- Anyone can insert views (anonymous tracking)
CREATE POLICY "Anyone can insert build views" ON public.build_views
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Admins can view all build views
CREATE POLICY "Admins can view all build views" ON public.build_views
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Build download tracking
CREATE TABLE public.build_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id uuid NOT NULL REFERENCES public.builds(id) ON DELETE CASCADE,
  file_type text NOT NULL,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.build_downloads ENABLE ROW LEVEL SECURITY;

-- Anyone can insert downloads
CREATE POLICY "Anyone can insert build downloads" ON public.build_downloads
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Admins can view all downloads
CREATE POLICY "Admins can view all build downloads" ON public.build_downloads
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Create indexes for performance
CREATE INDEX idx_build_views_build_id ON public.build_views(build_id);
CREATE INDEX idx_build_downloads_build_id ON public.build_downloads(build_id);
