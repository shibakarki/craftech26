import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Upload, Send, Plus } from 'lucide-react';

const AdminBuildUpload = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [categories, setCategories] = useState('');
  const [youtubeLink, setYoutubeLink] = useState('');
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [schematic, setSchematic] = useState<File | null>(null);
  const [world, setWorld] = useState<File | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const { user } = useAuth();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  // Only allow the specific admin user (shibakarki547@gmail.com) to upload schematics and world files
  const ADMIN_USER_ID = '326992a0-6d3c-4c6d-8818-e61ea274b876';
  const canUploadSchematicsAndWorlds = user?.id === ADMIN_USER_ID;

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setTags('');
    setCategories('');
    setYoutubeLink('');
    setThumbnail(null);
    setSchematic(null);
    setWorld(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canUploadSchematicsAndWorlds || !title.trim()) return;

    setUploading(true);
    try {
      let thumbnailUrl = '';
      let schematicUrl = '';
      let worldUrl = '';

      // Upload files
      if (thumbnail) {
        thumbnailUrl = await uploadFile({
          bucket: 'build-thumbnails',
          path: `${Date.now()}-${thumbnail.name}`,
          file: thumbnail
        });
      }

      if (schematic) {
        schematicUrl = await uploadFile({
          bucket: 'schematic-files',
          path: `${Date.now()}-${schematic.name}`,
          file: schematic
        });
      }

      if (world) {
        worldUrl = await uploadFile({
          bucket: 'world-files',
          path: `${Date.now()}-${world.name}`,
          file: world
        });
      }

      // Create build
      const { error } = await supabase
        .from('builds')
        .insert([
          {
            title: title.trim(),
            description: description.trim() || null,
            thumbnail_url: thumbnailUrl || null,
            schematic_file_url: schematicUrl || null,
            world_file_url: worldUrl || null,
            youtube_link: youtubeLink.trim() || null,
            tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
            categories: categories.split(',').map(cat => cat.trim()).filter(Boolean)
          }
        ]);

      if (error) throw error;

      resetForm();
      setIsOpen(false);
      
      toast({
        title: "Build uploaded!",
        description: "Build has been added to the community showcase."
      });
    } catch (error) {
      console.error('Error uploading build:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload build. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    return null;
  }

  if (!canUploadSchematicsAndWorlds) {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Upload Build
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Restriction</DialogTitle>
            <DialogDescription>
              Only the site administrator can upload world files and schematics.
            </DialogDescription>
          </DialogHeader>
          <div className="text-center py-4">
            <p className="text-muted-foreground">
              Regular users can share screenshots through the Community Showcase section.
              Please contact the administrator if you need to upload complete builds.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Upload Build
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Admin: Upload Build</DialogTitle>
          <DialogDescription>
            Upload a new build to the community showcase with world files and schematics.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Build Title *</Label>
            <Input
              id="title"
              placeholder="Epic Castle Build"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe your build..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[100px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="categories">Categories (comma-separated)</Label>
              <Input
                id="categories"
                placeholder="castle, medieval, fortress"
                value={categories}
                onChange={(e) => setCategories(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                placeholder="epic, detailed, survival-ready"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="youtube">YouTube Tutorial Link</Label>
            <Input
              id="youtube"
              type="url"
              placeholder="https://www.youtube.com/@crafTech26"
              value={youtubeLink}
              onChange={(e) => setYoutubeLink(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="thumbnail">Thumbnail Image</Label>
            <Input
              id="thumbnail"
              type="file"
              accept="image/*"
              onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="schematic">Schematic File (.litematic)</Label>
            <Input
              id="schematic"
              type="file"
              accept=".litematic,.schem,.schematic"
              onChange={(e) => setSchematic(e.target.files?.[0] || null)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="world">World File (.zip)</Label>
            <Input
              id="world"
              type="file"
              accept=".zip,.rar,.7z"
              onChange={(e) => setWorld(e.target.files?.[0] || null)}
            />
          </div>

          <Button type="submit" disabled={uploading || !title.trim()} className="w-full">
            <Send className="h-4 w-4 mr-2" />
            {uploading ? 'Uploading...' : 'Upload Build'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminBuildUpload;