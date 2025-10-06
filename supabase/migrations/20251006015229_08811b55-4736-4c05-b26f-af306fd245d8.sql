-- Phase 1: Fix Critical Privilege Escalation (URGENT)

-- 1. Drop the dangerous policy that allows anyone to manage builds
DROP POLICY IF EXISTS "Admin can manage builds" ON public.builds;

-- 2. Update builds table policies to use has_role function instead of checking profiles.role
DROP POLICY IF EXISTS "Admins can manage all builds" ON public.builds;
CREATE POLICY "Admins can manage all builds"
ON public.builds
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 3. Update comments table policies to use has_role function
DROP POLICY IF EXISTS "Admins can manage all comments" ON public.comments;
CREATE POLICY "Admins can manage all comments"
ON public.comments
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 4. Update community_submissions table policies to use has_role function
DROP POLICY IF EXISTS "Admins can delete all community submissions" ON public.community_submissions;
CREATE POLICY "Admins can delete all community submissions"
ON public.community_submissions
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can update all community submissions" ON public.community_submissions;
CREATE POLICY "Admins can update all community submissions"
ON public.community_submissions
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can view all community submissions" ON public.community_submissions;
CREATE POLICY "Admins can view all community submissions"
ON public.community_submissions
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 5. Remove role column from profiles table (CRITICAL: this was the privilege escalation vulnerability)
ALTER TABLE public.profiles DROP COLUMN IF EXISTS role;

-- Phase 2: Enhance Privacy Controls

-- 6. Restrict profile viewing to authenticated users only (prevents user enumeration)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);