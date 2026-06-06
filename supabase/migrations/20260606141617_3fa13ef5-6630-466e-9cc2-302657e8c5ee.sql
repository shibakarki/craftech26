
-- Allow public visibility of comments on public builds
CREATE POLICY "Public can view comments on public builds"
ON public.comments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.builds b
    WHERE b.id = comments.build_id
      AND (b.is_public = true OR public.has_role(auth.uid(), 'admin'::app_role))
  )
);

-- Allow public visibility of comment likes on public builds (for like counts)
CREATE POLICY "Public can view likes on public build comments"
ON public.comment_likes
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.comments c
    JOIN public.builds b ON b.id = c.build_id
    WHERE c.id = comment_likes.comment_id
      AND (b.is_public = true OR public.has_role(auth.uid(), 'admin'::app_role))
  )
);

-- Allow users to delete their own files from community-images bucket
CREATE POLICY "Users can delete their own community images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'community-images'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);
