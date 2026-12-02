DROP POLICY IF EXISTS "World files are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Schematic files are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Thumbnails are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Community images are publicly accessible" ON storage.objects;
CREATE POLICY "Admins can list published content files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id IN ('world-files', 'schematic-files', 'build-thumbnails', 'community-images') AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Creators can list their own community images" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'community-images' AND (storage.foldername(name))[1] = auth.uid()::text);