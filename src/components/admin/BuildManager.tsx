import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Upload, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFileUpload } from '@/hooks/useFileUpload';
import { toast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

export const BuildManager = () => {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBuild, setEditingBuild] = useState<Build | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { uploadFile, uploading } = useFileUpload();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    categories: '',
    tags: '',
    youtube_link: '',
  });

  const [files, setFiles] = useState({
    thumbnail: null as File | null,
    schematic: null as File | null,
    world: null as File | null,
  });

  useEffect(() => {
    fetchBuilds();
  }, []);

  const fetchBuilds = async () => {
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBuilds(data || []);
    } catch (error) {
      console.error('Error fetching builds:', error);
      toast({
        title: "Error",
        description: "Failed to fetch builds",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let thumbnailUrl = editingBuild?.thumbnail_url;
      let schematicUrl = editingBuild?.schematic_file_url;
      let worldUrl = editingBuild?.world_file_url;

      // Upload files if provided
      if (files.thumbnail) {
        const fileName = `${Date.now()}-${files.thumbnail.name}`;
        thumbnailUrl = await uploadFile({
          bucket: 'build-thumbnails',
          path: fileName,
          file: files.thumbnail,
        });
      }

      if (files.schematic) {
        const fileName = `${Date.now()}-${files.schematic.name}`;
        schematicUrl = await uploadFile({
          bucket: 'schematic-files',
          path: fileName,
          file: files.schematic,
        });
      }

      if (files.world) {
        const fileName = `${Date.now()}-${files.world.name}`;
        worldUrl = await uploadFile({
          bucket: 'world-files',
          path: fileName,
          file: files.world,
        });
      }

      const buildData = {
        title: formData.title,
        description: formData.description,
        categories: formData.categories ? formData.categories.split(',').map(c => c.trim()) : [],
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
        youtube_link: formData.youtube_link || null,
        thumbnail_url: thumbnailUrl,
        schematic_file_url: schematicUrl,
        world_file_url: worldUrl,
      };

      if (editingBuild) {
        const { error } = await supabase
          .from('builds')
          .update(buildData)
          .eq('id', editingBuild.id);

        if (error) throw error;
        toast({
          title: "Success",
          description: "Build updated successfully",
        });
      } else {
        const { error } = await supabase
          .from('builds')
          .insert([buildData]);

        if (error) throw error;
        toast({
          title: "Success",
          description: "Build created successfully",
        });
      }

      resetForm();
      setIsDialogOpen(false);
      fetchBuilds();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save build",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      categories: '',
      tags: '',
      youtube_link: '',
    });
    setFiles({
      thumbnail: null,
      schematic: null,
      world: null,
    });
    setEditingBuild(null);
  };

  const handleEdit = (build: Build) => {
    setEditingBuild(build);
    setFormData({
      title: build.title,
      description: build.description || '',
      categories: build.categories?.join(', ') || '',
      tags: build.tags?.join(', ') || '',
      youtube_link: build.youtube_link || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (buildId: string) => {
    if (!confirm('Are you sure you want to delete this build?')) return;

    try {
      const { error } = await supabase
        .from('builds')
        .delete()
        .eq('id', buildId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Build deleted successfully",
      });
      fetchBuilds();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete build",
        variant: "destructive",
      });
    }
  };

  if (loading && builds.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">Loading builds...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Build Management</h3>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add New Build
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingBuild ? 'Edit Build' : 'Add New Build'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="categories">Categories (comma-separated)</Label>
                  <Input
                    id="categories"
                    value={formData.categories}
                    onChange={(e) => setFormData({ ...formData, categories: e.target.value })}
                    placeholder="Castle, Medieval, Large"
                  />
                </div>

                <div>
                  <Label htmlFor="tags">Tags (comma-separated)</Label>
                  <Input
                    id="tags"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="creative, survival, tutorial"
                  />
                </div>

                <div>
                  <Label htmlFor="youtube_link">YouTube Link</Label>
                  <Input
                    id="youtube_link"
                    value={formData.youtube_link}
                    onChange={(e) => setFormData({ ...formData, youtube_link: e.target.value })}
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="thumbnail">Thumbnail Image</Label>
                    <Input
                      id="thumbnail"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFiles({ ...files, thumbnail: e.target.files?.[0] || null })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="schematic">Schematic File</Label>
                    <Input
                      id="schematic"
                      type="file"
                      accept=".litematic,.schem,.schematic"
                      onChange={(e) => setFiles({ ...files, schematic: e.target.files?.[0] || null })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="world">World File</Label>
                    <Input
                      id="world"
                      type="file"
                      accept=".zip,.rar,.7z"
                      onChange={(e) => setFiles({ ...files, world: e.target.files?.[0] || null })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={uploading || loading}>
                  {uploading ? 'Uploading...' : editingBuild ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {builds.map((build) => (
          <Card key={build.id} className="bg-card border-0 block-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{build.title}</CardTitle>
                  {build.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {build.description}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleEdit(build)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleDelete(build.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {build.categories && build.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {build.categories.map((category, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {category}
                      </Badge>
                    ))}
                  </div>
                )}
                
                <div className="flex gap-4 text-sm text-muted-foreground">
                  {build.schematic_file_url && (
                    <div className="flex items-center gap-1">
                      <Download className="h-4 w-4" />
                      Schematic
                    </div>
                  )}
                  {build.world_file_url && (
                    <div className="flex items-center gap-1">
                      <Download className="h-4 w-4" />
                      World
                    </div>
                  )}
                  {build.youtube_link && (
                    <div className="flex items-center gap-1">
                      <Upload className="h-4 w-4" />
                      Video
                    </div>
                  )}
                </div>

                <div className="text-xs text-muted-foreground">
                  Created: {new Date(build.created_at).toLocaleDateString()}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {builds.length === 0 && !loading && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            No builds found. Create your first build to get started.
          </CardContent>
        </Card>
      )}
    </div>
  );
};