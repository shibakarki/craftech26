import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Send, Plus, Loader2, CheckCircle2, X } from 'lucide-react';
import UploadProgressBar from './UploadProgressBar';

const AdminBuildUpload = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [categories, setCategories] = useState('');
  const [youtubeLink, setYoutubeLink] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [ytId, setYtId] = useState('');
  const [ytDuration, setYtDuration] = useState('');
  const [ytPublishedAt, setYtPublishedAt] = useState('');
  const [channelName, setChannelName] = useState('');
  const [galleryImages, setGalleryImages] = useState<File[]>([]);
  const [schematic, setSchematic] = useState<File | null>(null);
  const [world, setWorld] = useState<File | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [ytFetching, setYtFetching] = useState(false);
  const [ytError, setYtError] = useState('');
  const [schematicParsing, setSchematicParsing] = useState(false);
  const [schematicResult, setSchematicResult] = useState<string | null>(null);
  const [schematicError, setSchematicError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadedSummary, setUploadedSummary] = useState<{ title: string; thumbnailUrl: string } | null>(null);
  
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const resetForm = () => {
    setTitle(''); setDescription(''); setTags(''); setCategories('');
    setYoutubeLink(''); setThumbnailUrl(''); setYtId(''); setYtDuration(''); setYtPublishedAt('');
    setChannelName('');
    setGalleryImages([]); setSchematic(null); setWorld(null); setYtError('');
    setSchematicParsing(false); setSchematicResult(null); setSchematicError(null);
    setUploadSuccess(false); setUploadedSummary(null);
    setUploadProgress(0); setUploadComplete(false);
  };

  const handleDismiss = () => {
    resetForm();
    setIsOpen(false);
  };

  const handleYouTubeBlur = async () => {
    const url = youtubeLink.trim();
    if (!url || !url.match(/youtube\.com|youtu\.be/i)) return;

    setYtFetching(true);
    setYtError('');

    try {
      const { data, error } = await supabase.functions.invoke('fetch-yt-metadata', {
        body: { url },
      });
      if (error) throw new Error(error.message || 'Failed to fetch metadata');
      if (data?.error) throw new Error(data.error);

      setTitle(prev => prev || data.title || '');
      setDescription(prev => prev || data.description || '');
      setTags(prev => prev || (data.tags || []).join(', '));
      setThumbnailUrl(data.thumbnail_url || '');
      setYtId(data.yt_id || '');
      setYtDuration(data.yt_duration || '');
      setYtPublishedAt(data.yt_published_at || '');
      setChannelName(data.channel_name || '');
    } catch (err: any) {
      setYtError(err.message || 'Failed to fetch YouTube metadata');
    } finally {
      setYtFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !title.trim()) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadComplete(false);
    try {
      let schematicUrl = '';
      let worldUrl = '';
      let progressStep = 0;
      const totalSteps = (schematic ? 1 : 0) + (world ? 1 : 0) + galleryImages.length + 1;
      const stepSize = 90 / totalSteps;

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
          categories: categories.split(',').map(cat => cat.trim()).filter(Boolean),
          yt_id: ytId || null,
          yt_duration: ytDuration || null,
          yt_published_at: ytPublishedAt || null,
          channel_name: channelName || null,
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

      // Parse schematic if uploaded
      if (schematicUrl && buildData) {
        setSchematicParsing(true);
        setSchematicResult(null);
        setSchematicError(null);
        try {
          const { data: parseData, error: parseErr } = await supabase.functions.invoke('parse-schematic', {
            body: { build_id: buildData.id, file_url: schematicUrl },
          });
          if (parseErr) throw new Error(parseErr.message);
          if (parseData?.error) throw new Error(parseData.error);
          setSchematicResult(`Found ${parseData.unique_materials} materials (${parseData.total_blocks.toLocaleString()} blocks)`);
        } catch (err: any) {
          setSchematicError(err.message || 'Failed to parse schematic');
        } finally {
          setSchematicParsing(false);
        }
      }

      setUploadProgress(100);
      setUploadComplete(true);
      setUploadSuccess(true);
      setUploadedSummary({ title: title.trim(), thumbnailUrl: thumbnailUrl || '' });
    } catch (error) {
      console.error('Error uploading build:', error);
      toast({ title: "Upload failed", description: "Failed to upload build. Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  if (!user || !isAdmin) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && uploadSuccess) { handleDismiss(); } else { setIsOpen(open); } }}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Upload Build
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        {uploadSuccess ? (
          <>
            <div className="flex flex-col items-center gap-4 py-6">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
              <h2 className="text-lg font-semibold text-foreground">Build uploaded successfully!</h2>
              {uploadedSummary && (
                <div className="w-full space-y-3 rounded-lg border border-border bg-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">{uploadedSummary.title}</p>
                  {uploadedSummary.thumbnailUrl && (
                    <img src={uploadedSummary.thumbnailUrl} alt="Thumbnail" className="rounded-md border border-border max-h-36 w-auto object-contain" />
                  )}
                  {schematicResult && (
                    <p className="text-xs text-green-600 dark:text-green-400">✓ {schematicResult}</p>
                  )}
                  {schematicError && (
                    <p className="text-xs text-destructive">✗ Schematic: {schematicError}</p>
                  )}
                </div>
              )}
              <Button onClick={handleDismiss} variant="outline" className="w-full h-9 mt-2">
                <X className="h-3.5 w-3.5 mr-2" />
                Close
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader className="pb-2">
              <DialogTitle className="text-base">Upload Build</DialogTitle>
              <DialogDescription className="text-xs">
                Paste a YouTube link to auto-fill metadata, or fill manually.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="youtube" className="text-xs">YouTube Link</Label>
                <div className="relative">
                  <Input id="youtube" type="url" placeholder="https://youtube.com/watch?v=..." value={youtubeLink} onChange={(e) => setYoutubeLink(e.target.value)} onBlur={handleYouTubeBlur} className={`h-8 text-sm ${ytFetching ? 'pr-9' : ''}`} />
                  {ytFetching && <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                </div>
                {ytError && <p className="text-xs text-destructive">{ytError}</p>}
              </div>

              {thumbnailUrl && (
                <div className="space-y-1">
                  <Label className="text-xs">Thumbnail Preview</Label>
                  <img src={thumbnailUrl} alt="YouTube thumbnail" className="rounded-md border border-border max-h-36 w-auto object-contain" />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="title" className="text-xs">Title *</Label>
                  <Input id="title" placeholder="Epic Castle Build" value={title} onChange={(e) => setTitle(e.target.value)} className="h-8 text-sm" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="categories" className="text-xs">Categories</Label>
                  <Input id="categories" placeholder="castle, medieval" value={categories} onChange={(e) => setCategories(e.target.value)} className="h-8 text-sm" />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="description" className="text-xs">Description</Label>
                <Textarea id="description" placeholder="Describe your build..." value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[60px] text-sm resize-none" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="tags" className="text-xs">Tags</Label>
                <Input id="tags" placeholder="epic, detailed" value={tags} onChange={(e) => setTags(e.target.value)} className="h-8 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="gallery" className="text-xs">Gallery Images</Label>
                  <Input id="gallery" type="file" accept="image/*" multiple onChange={(e) => setGalleryImages(Array.from(e.target.files || []))} className="h-8 text-xs file:text-xs" />
                  {galleryImages.length > 0 && <p className="text-xs text-muted-foreground">{galleryImages.length} selected</p>}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="schematic" className="text-xs">Schematic (.litematic)</Label>
                  <Input id="schematic" type="file" accept=".litematic,.schem,.schematic" onChange={(e) => setSchematic(e.target.files?.[0] || null)} className="h-8 text-xs file:text-xs" />
                </div>
              </div>

              {schematicParsing && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Parsing schematic...
                </div>
              )}
              {schematicResult && <p className="text-xs text-green-600 dark:text-green-400">✓ {schematicResult}</p>}
              {schematicError && <p className="text-xs text-destructive">✗ {schematicError}</p>}

              <div className="space-y-1">
                <Label htmlFor="world" className="text-xs">World File (.zip)</Label>
                <Input id="world" type="file" accept=".zip,.rar,.7z" onChange={(e) => setWorld(e.target.files?.[0] || null)} className="h-8 text-xs file:text-xs" />
              </div>

              {uploading && <UploadProgressBar progress={uploadProgress} isComplete={uploadComplete} label="Uploading build files..." />}

              <Button type="submit" disabled={uploading || !title.trim()} className="w-full h-9">
                <Send className="h-3.5 w-3.5 mr-2" />
                {uploading ? 'Uploading...' : 'Upload Build'}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AdminBuildUpload;
