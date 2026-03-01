
-- Admin activity log table
CREATE TABLE public.admin_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL,
  action_type text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all activity logs"
  ON public.admin_activity_log FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert activity logs"
  ON public.admin_activity_log FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Add is_public column to builds for visibility control
ALTER TABLE public.builds ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true;

-- Create index for faster activity log queries
CREATE INDEX idx_admin_activity_log_created_at ON public.admin_activity_log(created_at DESC);
CREATE INDEX idx_admin_activity_log_admin_user ON public.admin_activity_log(admin_user_id);
