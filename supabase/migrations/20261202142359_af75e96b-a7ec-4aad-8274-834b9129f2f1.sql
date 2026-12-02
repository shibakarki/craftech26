CREATE TABLE public.asset_download_receipts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 asset_id uuid NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
 fingerprint text NOT NULL,
 download_day date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (asset_id, fingerprint, download_day)
);
GRANT ALL ON public.asset_download_receipts TO service_role;
ALTER TABLE public.asset_download_receipts ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER update_asset_download_receipts_updated_at BEFORE UPDATE ON public.asset_download_receipts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE OR REPLACE FUNCTION public.record_asset_download(_asset_id uuid, _fingerprint text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE receipt_id uuid;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN
   RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
 END IF;
 IF _fingerprint IS NULL OR _fingerprint !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid receipt'; END IF;
 PERFORM 1 FROM public.assets WHERE id = _asset_id AND is_public = true AND schematic_file_url IS NOT NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Download unavailable'; END IF;
 INSERT INTO public.asset_download_receipts(asset_id, fingerprint) VALUES (_asset_id, _fingerprint)
 ON CONFLICT (asset_id, fingerprint, download_day) DO NOTHING RETURNING id INTO receipt_id;
 IF receipt_id IS NOT NULL THEN
   PERFORM public.increment_asset_download(_asset_id);
   INSERT INTO public.asset_downloads(asset_id, user_id) VALUES (_asset_id, NULL);
 END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.record_asset_download(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_asset_download(uuid,text) TO service_role;