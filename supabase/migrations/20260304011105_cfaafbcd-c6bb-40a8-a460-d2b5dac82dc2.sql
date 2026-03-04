
-- 1. Create minecraft_items table
CREATE TABLE IF NOT EXISTS public.minecraft_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id text UNIQUE NOT NULL,
  name text NOT NULL,
  image_url text,
  category text,
  created_at timestamptz DEFAULT now()
);

-- 2. Add foreign key to build_materials
ALTER TABLE public.build_materials
  ADD COLUMN IF NOT EXISTS minecraft_item_id uuid
  REFERENCES public.minecraft_items(id) ON DELETE SET NULL;

-- 3. Enable RLS
ALTER TABLE public.minecraft_items ENABLE ROW LEVEL SECURITY;

-- 4. RLS policies
CREATE POLICY "Anyone can view minecraft items"
  ON public.minecraft_items FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert minecraft items"
  ON public.minecraft_items FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update minecraft items"
  ON public.minecraft_items FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete minecraft items"
  ON public.minecraft_items FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));
