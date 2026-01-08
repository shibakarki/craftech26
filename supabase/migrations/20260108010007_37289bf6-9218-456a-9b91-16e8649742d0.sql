-- Create table to cache parsed schematic materials
CREATE TABLE public.build_materials (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  build_id uuid NOT NULL UNIQUE,
  materials jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_blocks integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.build_materials ENABLE ROW LEVEL SECURITY;

-- Anyone can view materials (public data)
CREATE POLICY "Anyone can view build materials"
ON public.build_materials
FOR SELECT
USING (true);

-- Admins can manage all materials
CREATE POLICY "Admins can manage all build materials"
ON public.build_materials
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_build_materials_updated_at
BEFORE UPDATE ON public.build_materials
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();