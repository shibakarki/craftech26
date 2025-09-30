-- Insert fake user builds with generated screenshots
INSERT INTO public.builds (
  title, 
  description, 
  thumbnail_url, 
  tags, 
  categories, 
  youtube_link, 
  schematic_file_url, 
  world_file_url
) VALUES 
(
  'Dragon''s Keep - Mountain Fortress',
  'Built this massive dragon-themed fortress on a mountain peak! Features include: multiple dragon statues, a treasure chamber, spiral towers, bridge connecting to nearby peaks, and a working dragon egg shrine. Took me 3 weeks of building in survival mode. The interior has themed rooms including a dragon rider''s armory, ancient library, and ceremonial halls. Perfect for fantasy servers!',
  '/src/assets/user-castle-build.jpg',
  ARRAY['dragon', 'mountain', 'fortress', 'fantasy', 'survival', 'epic', 'detailed'],
  ARRAY['castle', 'fantasy', 'mountain'],
  'https://www.youtube.com/@crafTech26',
  'https://example.com/downloads/dragon-keep.litematic',
  'https://example.com/downloads/dragon-keep-world.zip'
),
(
  'Neon City - Futuristic Metropolis', 
  'My cyberpunk city build featuring 50+ skyscrapers, underground metro system, flying car paths, and massive neon displays! Each building has unique interiors - shopping malls, apartments, offices, and entertainment districts. The city spans 2000x2000 blocks and includes working redstone traffic lights, elevators, and automated systems. This is my biggest project yet - 6 months of work!',
  '/src/assets/user-city-build.jpg',
  ARRAY['cyberpunk', 'city', 'skyscraper', 'neon', 'futuristic', 'redstone', 'mega-build'],
  ARRAY['city', 'modern', 'redstone'],
  'https://www.youtube.com/@crafTech26', 
  'https://example.com/downloads/neon-city.litematic',
  'https://example.com/downloads/neon-city-world.zip'
);