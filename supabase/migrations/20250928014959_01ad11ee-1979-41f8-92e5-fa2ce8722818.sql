-- Insert a comprehensive fake build with all features
INSERT INTO public.builds (
  title,
  description,
  thumbnail_url,
  world_file_url,
  schematic_file_url,
  categories,
  tags,
  youtube_link
) VALUES (
  'Epic Medieval Castle Complex',
  'A massive medieval castle featuring multiple towers, a grand throne room, royal quarters, dungeon, stables, and surrounding village. This build took over 200 hours to complete and includes intricate details like working redstone mechanisms, hidden passages, and authentic medieval architecture. Perfect for survival or creative mode servers looking for an impressive centerpiece.',
  'https://images.unsplash.com/photo-1520637836862-4d197d17c60a?w=800&h=600&fit=crop',
  'https://example.com/downloads/medieval-castle-world.zip',
  'https://example.com/downloads/medieval-castle.litematic',
  ARRAY['castle', 'medieval', 'fortress', 'royal'],
  ARRAY['epic', 'detailed', 'survival-ready', 'redstone', 'village', 'towers', 'medieval-architecture'],
  'https://www.youtube.com/@crafTech26'
);