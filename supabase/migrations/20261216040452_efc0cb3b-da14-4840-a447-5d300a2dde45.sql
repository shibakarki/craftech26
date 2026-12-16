CREATE OR REPLACE FUNCTION public.prevent_submission_status_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      RAISE EXCEPTION 'Only admins can change submission status';
    END IF;

    IF NEW.status = 'approved' AND OLD.user_id = auth.uid() THEN
      RAISE EXCEPTION 'A different admin must approve your submission';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;