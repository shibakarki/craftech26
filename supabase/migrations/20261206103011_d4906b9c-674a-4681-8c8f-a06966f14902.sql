ALTER TABLE public.community_submissions
  ADD COLUMN architectural_styles text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN tags text[] NOT NULL DEFAULT '{}'::text[];

CREATE OR REPLACE FUNCTION public.validate_community_build_metadata()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF cardinality(NEW.architectural_styles) > 4 OR cardinality(NEW.tags) > 10
     OR array_ndims(NEW.architectural_styles) > 1 OR array_ndims(NEW.tags) > 1 THEN
    RAISE EXCEPTION 'Too many build styles or tags' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(NEW.architectural_styles || NEW.tags) AS label
             WHERE label IS NULL OR length(btrim(label)) = 0 OR length(label) > 40) THEN
    RAISE EXCEPTION 'Build styles and tags must contain 1 to 40 characters' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_community_build_metadata() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER validate_community_build_metadata
BEFORE INSERT OR UPDATE ON public.community_submissions
FOR EACH ROW EXECUTE FUNCTION public.validate_community_build_metadata();