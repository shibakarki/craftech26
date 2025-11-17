-- Create build_images table for multiple images per build
CREATE TABLE public.build_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  build_id UUID NOT NULL,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.build_images ENABLE ROW LEVEL SECURITY;

-- Create policies for build_images
CREATE POLICY "Anyone can view build images"
ON public.build_images
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage all build images"
ON public.build_images
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_build_images_updated_at
BEFORE UPDATE ON public.build_images
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster queries
CREATE INDEX idx_build_images_build_id ON public.build_images(build_id);
CREATE INDEX idx_build_images_display_order ON public.build_images(build_id, display_order);