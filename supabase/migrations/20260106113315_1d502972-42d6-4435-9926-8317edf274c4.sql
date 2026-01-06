-- Update storage buckets with file type and size restrictions

-- build-thumbnails: Images only, 10MB max
UPDATE storage.buckets 
SET 
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  file_size_limit = 10485760  -- 10MB in bytes
WHERE id = 'build-thumbnails';

-- community-images: Images only, 10MB max  
UPDATE storage.buckets 
SET 
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  file_size_limit = 10485760  -- 10MB in bytes
WHERE id = 'community-images';

-- world-files: ZIP files, 100MB max
UPDATE storage.buckets 
SET 
  allowed_mime_types = ARRAY['application/zip', 'application/x-zip-compressed', 'application/octet-stream'],
  file_size_limit = 104857600  -- 100MB in bytes
WHERE id = 'world-files';

-- schematic-files: Schematic files (various formats), 50MB max
UPDATE storage.buckets 
SET 
  allowed_mime_types = ARRAY['application/octet-stream', 'application/x-nbt', 'application/gzip'],
  file_size_limit = 52428800  -- 50MB in bytes
WHERE id = 'schematic-files';