
-- Restrict build_images SELECT to public builds or admins
DROP POLICY IF EXISTS "Anyone can view build images" ON public.build_images;
CREATE POLICY "Public build images are visible" ON public.build_images
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.builds b
    WHERE b.id = build_images.build_id
      AND (b.is_public = true OR public.has_role(auth.uid(), 'admin'::app_role))
  )
);

-- Restrict build_materials SELECT to public builds or admins
DROP POLICY IF EXISTS "Anyone can view build materials" ON public.build_materials;
CREATE POLICY "Public build materials are visible" ON public.build_materials
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.builds b
    WHERE b.id = build_materials.build_id
      AND (b.is_public = true OR public.has_role(auth.uid(), 'admin'::app_role))
  )
);

-- Remove orphaned storage policies referencing non-existent buckets
DROP POLICY IF EXISTS "Authenticated users can upload schematics" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload world files" ON storage.objects;
DROP POLICY IF EXISTS "Everyone can view schematics" ON storage.objects;
DROP POLICY IF EXISTS "Everyone can view world files" ON storage.objects;
