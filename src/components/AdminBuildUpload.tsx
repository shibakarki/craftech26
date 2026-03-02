import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Upload, Send, Plus } from 'lucide-react';
import UploadProgressBar from './UploadProgressBar';

const AdminBuildUpload = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [categories, setCategories] = useState('');
  const [youtubeLink, setYoutubeLink] = useState('');
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [galleryImages, setGalleryImages] = useState<File[]>([]);
  const [schematic, setSchematic] = useState<File | null>(null);
  const [world, setWorld] = useState<File | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setTags('');
    setCategories('');
    setYoutubeLink('');
    setThumbnail(null);
    setGalleryImages([]);
    setSchematic(null);
    setWorld(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !title.trim()) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadComplete(false);
    try {
      let thumbnailUrl = '';
      let schematicUrl = '';
      let worldUrl = '';
      let progressStep = 0;
      const totalSteps = (thumbnail ? 1 : 0) + (schematic ? 1 : 0) + (world ? 1 : 0) + galleryImages.length + 1;
      const stepSize = 90 / totalSteps;

      if (thumbnail) {
        thumbnailUrl = await uploadFile({ bucket: 'build-thumbnails', path: `${Date.now()}-${thumbnail.name}`, file: thumbnail });
        progressStep++; setUploadProgress(progressStep * stepSize);
      }

      if (schematic) {
        schematicUrl = await uploadFile({ bucket: 'schematic-files', path: `${Date.now()}-${schematic.name}`, file: schematic });
        progressStep++; setUploadProgress(progressStep * stepSize);
      }

      if (world) {
        worldUrl = await uploadFile({ bucket: 'world-files', path: `${Date.now()}-${world.name}`, file: world });
        progressStep++; setUploadProgress(progressStep * stepSize);
      }

      const { data: buildData, error } = await supabase
        .from('builds')
        .insert([{
          title: title.trim(),
          description: description.trim() || null,
          thumbnail_url: thumbnailUrl || null,
          schematic_file_url: schematicUrl || null,
          world_file_url: worldUrl || null,
          youtube_link: youtubeLink.trim() || null,
          tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
          categories: categories.split(',').map(cat => cat.trim()).filter(Boolean)
        }])
        .select()
        .single();

      if (error) throw error;
      progressStep++; setUploadProgress(progressStep * stepSize);

      if (galleryImages.length > 0 && buildData) {
        for (let i = 0; i < galleryImages.length; i++) {
          const image = galleryImages[i];
          const imageUrl = await uploadFile({ bucket: 'build-thumbnails', path: `gallery/${buildData.id}-${Date.now()}-${i}-${image.name}`, file: image });
          await supabase.from('build_images').insert({ build_id: buildData.id, image_url: imageUrl, display_order: i });
          progressStep++; setUploadProgress(progressStep * stepSize);
        }
      }

      setUploadProgress(100);
      setUploadComplete(true);
      await new Promise(r => setTimeout(r, 1500));

      resetForm();
      setUploadProgress(0);
      setUploadComplete(false);
      setIsOpen(false);
      
      toast({ title: "Build uploaded!", description: "Build has been added to the community showcase." });
    } catch (error) {
      console.error('Error uploading build:', error);
      toast({ title: "Upload failed", description: "Failed to upload build. Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  if (!user || !isAdmin) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Upload Build
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Upload Build</DialogTitle>
          <DialogDescription className="text-xs">
            Add a new build with files and schematics.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="title" className="text-xs">Title *</Label>
              <Input
                id="title"
                placeholder="Epic Castle Build"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-8 text-sm"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="youtube" className="text-xs">YouTube Link</Label>
              <Input
                id="youtube"
                type="url"
                placeholder="https://youtube.com/..."
                value={youtubeLink}
                onChange={(e) => setYoutubeLink(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="description" className="text-xs">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe your build..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[60px] text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="categories" className="text-xs">Categories</Label>
              <Input
                id="categories"
                placeholder="castle, medieval"
                value={categories}
                onChange={(e) => setCategories(e.target.value)}
                className="h-8 text-sm"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="tags" className="text-xs">Tags</Label>
              <Input
                id="tags"
                placeholder="epic, detailed"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="thumbnail" className="text-xs">Thumbnail</Label>
              <Input
                id="thumbnail"
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
                className="h-8 text-xs file:text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="gallery" className="text-xs">Gallery Images</Label>
              <Input
                id="gallery"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setGalleryImages(Array.from(e.target.files || []))}
                className="h-8 text-xs file:text-xs"
              />
              {galleryImages.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {galleryImages.length} selected
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="schematic" className="text-xs">Schematic (.litematic)</Label>
              <Input
                id="schematic"
                type="file"
                accept=".litematic,.schem,.schematic"
                onChange={(e) => setSchematic(e.target.files?.[0] || null)}
                className="h-8 text-xs file:text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="world" className="text-xs">World File (.zip)</Label>
              <Input
                id="world"
                type="file"
                accept=".zip,.rar,.7z"
                onChange={(e) => setWorld(e.target.files?.[0] || null)}
                className="h-8 text-xs file:text-xs"
              />
            </div>
          </div>

          {uploading && (
            <UploadProgressBar progress={uploadProgress} isComplete={uploadComplete} label="Uploading build files..." />
          )}

          <Button type="submit" disabled={uploading || !title.trim()} className="w-full h-9">
            <Send className="h-3.5 w-3.5 mr-2" />
            {uploading ? 'Uploading...' : 'Upload Build'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminBuildUpload;