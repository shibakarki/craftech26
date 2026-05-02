-- Table to track schematic viewer uploads
CREATE TABLE IF NOT EXISTS public.schematic_viewer_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  file_size BIGINT NOT NULL,
  format TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT schematic_viewer_files_size_chk CHECK (file_size > 0 AND file_size <= 2097152),
  CONSTRAINT schematic_viewer_files_format_chk CHECK (format IN ('litematic','schem','schematic')),
  CONSTRAINT schematic_viewer_files_name_chk CHECK (char_length(file_name) BETWEEN 1 AND 200)
);

CREATE INDEX IF NOT EXISTS schematic_viewer_files_user_idx ON public.schematic_viewer_files(user_id);
CREATE INDEX IF NOT EXISTS schematic_viewer_files_created_idx ON public.schematic_viewer_files(created_at DESC);

ALTER TABLE public.schematic_viewer_files ENABLE ROW LEVEL SECURITY;

-- Owners can manage their own rows
CREATE POLICY "Users can view their own schematic files"
  ON public.schematic_viewer_files
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can upload schematic files"
  ON public.schematic_viewer_files
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own schematic files"
  ON public.schematic_viewer_files
  FOR DELETE
  USING (auth.uid() = user_id);

-- Admins manage everything
CREATE POLICY "Admins can manage schematic files"
  ON public.schematic_viewer_files
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TRIGGER set_schematic_viewer_files_updated_at
  BEFORE UPDATE ON public.schematic_viewer_files
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Private storage bucket (we serve via signed URLs)
INSERT INTO storage.buckets (id, name, public)
VALUES ('schematic-viewer', 'schematic-viewer', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: users manage files under a folder named after their user_id
CREATE POLICY "Users can read their own schematic-viewer files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'schematic-viewer'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can upload to their own schematic-viewer folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'schematic-viewer'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own schematic-viewer files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'schematic-viewer'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Admins can read schematic-viewer files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'schematic-viewer'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );

CREATE POLICY "Admins can delete schematic-viewer files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'schematic-viewer'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );