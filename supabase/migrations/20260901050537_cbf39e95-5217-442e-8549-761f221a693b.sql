CREATE TABLE public.assets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'misc',
  tags TEXT[] NOT NULL DEFAULT '{}',
  thumbnail_url TEXT,
  schematic_file_url TEXT,
  mc_version TEXT,
  width INTEGER,
  height INTEGER,
  length INTEGER,
  total_blocks INTEGER NOT NULL DEFAULT 0,
  download_count INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.asset_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.asset_downloads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_assets_category ON public.assets(category);
CREATE INDEX idx_assets_created_at ON public.assets(created_at DESC);
CREATE INDEX idx_asset_images_asset ON public.asset_images(asset_id);
CREATE INDEX idx_asset_downloads_asset ON public.asset_downloads(asset_id);

GRANT SELECT ON public.assets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;

GRANT SELECT ON public.asset_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.asset_images TO authenticated;
GRANT ALL ON public.asset_images TO service_role;

GRANT INSERT ON public.asset_downloads TO anon;
GRANT SELECT, INSERT ON public.asset_downloads TO authenticated;
GRANT ALL ON public.asset_downloads TO service_role;

ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_downloads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public assets are viewable by everyone"
  ON public.assets FOR SELECT
  USING (is_public = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage assets"
  ON public.assets FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Asset images of public assets are viewable by everyone"
  ON public.asset_images FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.assets a
    WHERE a.id = asset_images.asset_id
      AND (a.is_public = true OR public.has_role(auth.uid(), 'admin'))
  ));

CREATE POLICY "Admins can manage asset images"
  ON public.asset_images FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can record an asset download"
  ON public.asset_downloads FOR INSERT
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Admins can view asset downloads"
  ON public.asset_downloads FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_assets_updated_at
  BEFORE UPDATE ON public.assets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.increment_asset_download(_asset_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.assets SET download_count = download_count + 1 WHERE id = _asset_id;
$$;

GRANT EXECUTE ON FUNCTION public.increment_asset_download(UUID) TO anon, authenticated;