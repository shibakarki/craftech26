-- Add admin role to profiles table
ALTER TABLE public.profiles 
ADD COLUMN role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin'));

-- Update existing profiles to have user role
UPDATE public.profiles SET role = 'user' WHERE role IS NULL;

-- Create admin policy for builds management
CREATE POLICY "Admins can manage all builds" 
ON public.builds 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Create admin policy for community submissions management
CREATE POLICY "Admins can manage all community submissions" 
ON public.community_submissions 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Create admin policy for comments management
CREATE POLICY "Admins can manage all comments" 
ON public.comments 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Create storage policy for schematic files
CREATE POLICY "Authenticated users can upload schematics" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'schematics' AND 
  auth.role() = 'authenticated'
);

CREATE POLICY "Everyone can view schematics" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'schematics');

-- Create storage policy for world files
CREATE POLICY "Authenticated users can upload world files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'worlds' AND 
  auth.role() = 'authenticated'
);

CREATE POLICY "Everyone can view world files" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'worlds');