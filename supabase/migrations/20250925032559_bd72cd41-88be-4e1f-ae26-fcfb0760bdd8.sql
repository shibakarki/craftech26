-- Create builds table for storing Minecraft builds
CREATE TABLE public.builds (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  world_file_url TEXT,
  schematic_file_url TEXT,
  youtube_link TEXT,
  categories TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.builds ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access (everyone can view builds)
CREATE POLICY "Anyone can view builds" 
ON public.builds 
FOR SELECT 
USING (true);

-- Create policy for admin insert/update/delete (will need auth later)
CREATE POLICY "Admin can manage builds" 
ON public.builds 
FOR ALL 
USING (true);

-- Create storage buckets for file uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('build-thumbnails', 'build-thumbnails', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('world-files', 'world-files', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('schematic-files', 'schematic-files', true);

-- Create policies for build thumbnails (public read, admin write)
CREATE POLICY "Thumbnails are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'build-thumbnails');

CREATE POLICY "Admin can upload thumbnails" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'build-thumbnails');

-- Create policies for world files (public read, admin write)
CREATE POLICY "World files are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'world-files');

CREATE POLICY "Admin can upload world files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'world-files');

-- Create policies for schematic files (public read, admin write)
CREATE POLICY "Schematic files are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'schematic-files');

CREATE POLICY "Admin can upload schematic files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'schematic-files');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_builds_updated_at
  BEFORE UPDATE ON public.builds
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();