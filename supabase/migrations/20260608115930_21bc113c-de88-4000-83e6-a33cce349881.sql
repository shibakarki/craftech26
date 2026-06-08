CREATE POLICY "Users can update own community images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'community-images' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'community-images' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update own schematic viewer files"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'schematic-viewer' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'schematic-viewer' AND (auth.uid())::text = (storage.foldername(name))[1]);