CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT CASE WHEN _user_id = auth.uid() OR auth.role() = 'service_role'
 THEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
 ELSE false END;
$$;
CREATE OR REPLACE FUNCTION public.increment_asset_download(_asset_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN
   RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
 END IF;
 UPDATE public.assets SET download_count = download_count + 1
 WHERE id = _asset_id AND is_public = true AND schematic_file_url IS NOT NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Download unavailable'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.increment_asset_download(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_asset_download(uuid) TO service_role;