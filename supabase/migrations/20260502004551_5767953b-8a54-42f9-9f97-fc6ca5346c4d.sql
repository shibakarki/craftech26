-- Fix builds SELECT policy to enforce is_public flag
DROP POLICY IF EXISTS "Anyone can view builds" ON public.builds;

CREATE POLICY "Public builds are visible to everyone"
  ON public.builds
  FOR SELECT
  USING (
    is_public = true
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );