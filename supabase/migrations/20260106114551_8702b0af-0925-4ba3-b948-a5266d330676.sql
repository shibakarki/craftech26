-- Fix: Drop vulnerable storage policies that allow anonymous uploads
-- These policies have NO authentication checks, allowing anyone to upload

DROP POLICY IF EXISTS "Admin can upload thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admin can upload world files" ON storage.objects;
DROP POLICY IF EXISTS "Admin can upload schematic files" ON storage.objects;

-- Create secure admin-only upload policies with authentication
CREATE POLICY "Admins can upload build thumbnails"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'build-thumbnails' AND
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can upload world files"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'world-files' AND
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can upload schematic files"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'schematic-files' AND
  has_role(auth.uid(), 'admin'::app_role)
);

-- Add DELETE policies for admins to manage files
CREATE POLICY "Admins can delete build thumbnails"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'build-thumbnails' AND
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can delete world files"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'world-files' AND
  has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can delete schematic files"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'schematic-files' AND
  has_role(auth.uid(), 'admin'::app_role)
);