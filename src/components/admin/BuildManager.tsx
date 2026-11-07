import { ListSkeleton } from "@/components/Skeletons";
import { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Upload, Loader2, FileText, Globe, X, Eye, EyeOff, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useFileUpload } from '@/hooks/useFileUpload';
import { toast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

export const BuildManager = () => {
  const navigate = useNavigate();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBuild, setEditingBuild] = useState<Build | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'hidden'>('all');
  const [inlineUploading, setInlineUploading] = useState<Record<string, string>>({});
  const { uploadFile, uploading } = useFileUpload();

  const schematicInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const worldInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [formData, setFormData] = useState({
    title: '', description: '', categories: '', tags: '', youtube_link: '',
    yt_id: '', yt_duration: '', yt_published_at: '', thumbnail_url: '', channel_name: '',
  });

  const [removeSchematic, setRemoveSchematic] = useState(false);
  const [removeWorld, setRemoveWorld] = useState(false);
  const [files, setFiles] = useState({ schematic: null as File | null, world: null as File | null });
  const [ytFetching, setYtFetching] = useState(false);
  const [ytError, setYtError] = useState('');
  const [schematicParsing, setSchematicParsing] = useState(false);
  const [schematicResult, setSchematicResult] = useState<string | null>(null);
  const [schematicError, setSchematicError] = useState<string | null>(null);

  const filteredBuilds = useMemo(() => {
    let filtered = builds;
    if (visibilityFilter === 'public') filtered = builds.filter(b => b.is_public);
    else if (visibilityFilter === 'hidden') filtered = builds.filter(b => !b.is_public);
    return filtered;
  }, [builds, visibilityFilter]);

  const publicCount = useMemo(() => builds.filter(b => b.is_public).length, [builds]);
  const hiddenCount = useMemo(() => builds.filter(b => !b.is_public).length, [builds]);

  useEffect(() => { fetchBuilds(); }, []);

  const fetchBuilds = async () => {
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .order('yt_published_at', { ascending: false, nullsFirst: false });
      if (error) throw error;
      // Secondary sort: builds without yt_published_at go to the end, sorted by created_at
      const sorted = (data || []).sort((a, b) => {
        const dateA = a.yt_published_at || '';
        const dateB = b.yt_published_at || '';
        if (dateA && dateB) return new Date(dateB).getTime() - new Date(dateA).getTime();
        if (dateA && !dateB) return -1;
        if (!dateA && dateB) return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
      setBuilds(sorted);
    } catch (error) {
      console.error('Error fetching builds:', error);
      toast({ title: "Error", description: "Failed to fetch builds", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublic = async (build: Build) => {
    try {
      const { error } = await supabase.from('builds').update({ is_public: !build.is_public }).eq('id', build.id);
      if (error) throw error;
      toast({ title: "Success", description: `Build ${build.is_public ? 'hidden' : 'published'} successfully` });
      fetchBuilds();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleInlineFileUpload = async (build: Build, fileType: 'schematic' | 'world', file: File) => {
    const key = `${build.id}-${fileType}`;
    setInlineUploading(prev => ({ ...prev, [key]: file.name }));
    try {
      const bucket = fileType === 'schematic' ? 'schematic-files' : 'world-files';
      const url = await uploadFile({ bucket, path: `${Date.now()}-${file.name}`, file });

      const updateData: any = fileType === 'schematic'
        ? { schematic_file_url: url, has_schematic: true }
        : { world_file_url: url };

      const { error } = await supabase.from('builds').update(updateData).eq('id', build.id);
      if (error) throw error;

      // Parse schematic if applicable
      if (fileType === 'schematic') {
        try {
          await supabase.functions.invoke('parse-schematic', { body: { build_id: build.id, file_url: url } });
        } catch {}
      }

      toast({ title: "Success", description: `${fileType === 'schematic' ? 'Schematic' : 'World'} file uploaded` });
      fetchBuilds();
    } catch (error: any) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    } finally {
      setInlineUploading(prev => { const n = { ...prev }; delete n[key]; return n; });
    }
  };

  const handleYouTubeBlur = async () => {
    const url = formData.youtube_link.trim();
    if (!url || !url.match(/youtube\.com|youtu\.be/i)) return;
    setYtFetching(true); setYtError('');
    try {
      const { data, error } = await supabase.functions.invoke('fetch-yt-metadata', { body: { url } });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setFormData(prev => ({
        ...prev,
        title: prev.title || data.title || '', description: prev.description || data.description || '',
        tags: prev.tags || (data.tags || []).join(', '), yt_id: data.yt_id || '',
        yt_duration: data.yt_duration || '', yt_published_at: data.yt_published_at || '',
        thumbnail_url: data.thumbnail_url || '', channel_name: prev.channel_name || data.channel_name || '',
      }));
    } catch (err: any) { setYtError(err.message); } finally { setYtFetching(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      let schematicUrl = editingBuild?.schematic_file_url;
      let worldUrl = editingBuild?.world_file_url;
      if (removeSchematic) schematicUrl = null;
      if (removeWorld) worldUrl = null;
      if (files.schematic) {
        schematicUrl = await uploadFile({ bucket: 'schematic-files', path: `${Date.now()}-${files.schematic.name}`, file: files.schematic });
      }
      if (files.world) {
        worldUrl = await uploadFile({ bucket: 'world-files', path: `${Date.now()}-${files.world.name}`, file: files.world });
      }
      const buildData: any = {
        title: formData.title, description: formData.description,
        categories: formData.categories ? formData.categories.split(',').map(c => c.trim()) : [],
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
        youtube_link: formData.youtube_link || null, thumbnail_url: formData.thumbnail_url || null,
        schematic_file_url: schematicUrl, world_file_url: worldUrl,
        yt_id: formData.yt_id || null, yt_duration: formData.yt_duration || null,
        yt_published_at: formData.yt_published_at || null, channel_name: formData.channel_name || null,
      };
      if (removeSchematic && !files.schematic) buildData.has_schematic = false;
      else if (files.schematic) buildData.has_schematic = true;

      let buildId = editingBuild?.id;
      if (editingBuild) {
        const { error } = await supabase.from('builds').update(buildData).eq('id', editingBuild.id);
        if (error) throw error;
        toast({ title: "Success", description: "Build updated successfully" });
      } else {
        const { data: newBuild, error } = await supabase.from('builds').insert([buildData]).select().single();
        if (error) throw error;
        buildId = newBuild.id;
        toast({ title: "Success", description: "Build created successfully" });
      }

      if (files.schematic && schematicUrl && buildId) {
        setSchematicParsing(true); setSchematicResult(null); setSchematicError(null);
        try {
          const { data: parseData, error: parseErr } = await supabase.functions.invoke('parse-schematic', { body: { build_id: buildId, file_url: schematicUrl } });
          if (parseErr) throw new Error(parseErr.message);
          if (parseData?.error) throw new Error(parseData.error);
          setSchematicResult(`Found ${parseData.unique_materials} materials (${parseData.total_blocks.toLocaleString()} blocks)`);
        } catch (err: any) { setSchematicError(err.message); } finally { setSchematicParsing(false); }
      }

      resetForm(); setIsDialogOpen(false); fetchBuilds();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to save build", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', categories: '', tags: '', youtube_link: '', yt_id: '', yt_duration: '', yt_published_at: '', thumbnail_url: '', channel_name: '' });
    setFiles({ schematic: null, world: null }); setEditingBuild(null); setYtError('');
    setRemoveSchematic(false); setRemoveWorld(false);
    setSchematicParsing(false); setSchematicResult(null); setSchematicError(null);
  };

  const handleEdit = (build: Build) => {
    setEditingBuild(build);
    setFormData({
      title: build.title, description: build.description || '',
      categories: build.categories?.join(', ') || '', tags: build.tags?.join(', ') || '',
      youtube_link: build.youtube_link || '', yt_id: build.yt_id || '',
      yt_duration: build.yt_duration || '', yt_published_at: build.yt_published_at || '',
      thumbnail_url: build.thumbnail_url || '', channel_name: build.channel_name || '',
    });
    setRemoveSchematic(false); setRemoveWorld(false); setIsDialogOpen(true);
  };

  const handleDelete = async (buildId: string) => {
    if (!confirm('Are you sure you want to delete this build?')) return;
    try {
      const { error } = await supabase.from('builds').delete().eq('id', buildId);
      if (error) throw error;
      toast({ title: "Success", description: "Build deleted successfully" });
      fetchBuilds();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const renderBuildCard = (build: Build) => {
    const schematicKey = `${build.id}-schematic`;
    const worldKey = `${build.id}-world`;
    const isUploadingSchematic = !!inlineUploading[schematicKey];
    const isUploadingWorld = !!inlineUploading[worldKey];

    return (
      <Card key={build.id} className="bg-card border-0 block-shadow">
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <CardTitle className="text-lg truncate">{build.title}</CardTitle>
                <Badge variant={build.is_public ? 'default' : 'secondary'} className="shrink-0 text-xs">
                  {build.is_public ? 'Public' : 'Hidden'}
                </Badge>
              </div>
              {build.channel_name && <p className="text-xs text-muted-foreground">By {build.channel_name}</p>}
              {build.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{build.description}</p>}
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Button size="sm" variant="ghost" onClick={() => handleTogglePublic(build)} title={build.is_public ? 'Hide' : 'Publish'} className="h-8 w-8 p-0">
                {build.is_public ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleEdit(build)} className="h-8 w-8 p-0"><Edit className="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" onClick={() => handleDelete(build.id)} className="text-destructive hover:text-destructive h-8 w-8 p-0"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            {build.categories && build.categories.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {build.categories.map((category, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">{category}</Badge>
                ))}
              </div>
            )}

            {/* Inline file management */}
            <div className="flex flex-wrap gap-2">
              {/* Schematic */}
              <input
                ref={el => { schematicInputRefs.current[build.id] = el; }}
                type="file"
                accept=".litematic,.schem,.schematic"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleInlineFileUpload(build, 'schematic', file);
                  e.target.value = '';
                }}
              />
              {isUploadingSchematic ? (
                <Badge variant="outline" className="gap-1.5 py-1.5 px-3">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span className="text-xs">Uploading schematic...</span>
                </Badge>
              ) : build.schematic_file_url ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1.5 border-primary/30 bg-primary/5 hover:bg-primary/10"
                  onClick={() => schematicInputRefs.current[build.id]?.click()}
                >
                  <FileText className="h-3 w-3 text-primary" />
                  Replace Schematic
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1.5 border-dashed"
                  onClick={() => schematicInputRefs.current[build.id]?.click()}
                >
                  <Plus className="h-3 w-3" />
                  Add Schematic
                </Button>
              )}

              {/* World */}
              <input
                ref={el => { worldInputRefs.current[build.id] = el; }}
                type="file"
                accept=".zip,.rar,.7z"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleInlineFileUpload(build, 'world', file);
                  e.target.value = '';
                }}
              />
              {isUploadingWorld ? (
                <Badge variant="outline" className="gap-1.5 py-1.5 px-3">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span className="text-xs">Uploading world...</span>
                </Badge>
              ) : build.world_file_url ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1.5 border-primary/30 bg-primary/5 hover:bg-primary/10"
                  onClick={() => worldInputRefs.current[build.id]?.click()}
                >
                  <Globe className="h-3 w-3 text-primary" />
                  Replace World
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1.5 border-dashed"
                  onClick={() => worldInputRefs.current[build.id]?.click()}
                >
                  <Plus className="h-3 w-3" />
                  Add World
                </Button>
              )}
            </div>

            {/* Edit Material List button — available for all builds so admins can build the list manually */}
            <div className="pt-1">
              <Button
                size="sm"
                variant="default"
                className="h-8 text-xs gap-1.5 w-full sm:w-auto"
                onClick={() => navigate(`/admin/materials/${build.id}`)}
              >
                <Package className="h-3.5 w-3.5" />
                Edit Material List
              </Button>
            </div>

            <div className="flex gap-3 text-xs text-muted-foreground">
              {build.youtube_link && (
                <div className="flex items-center gap-1">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Video</span>
                </div>
              )}
              <span className="ml-auto">
                {build.yt_published_at
                  ? `YT: ${new Date(build.yt_published_at).toLocaleDateString()}`
                  : new Date(build.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading && builds.length === 0) {
    return <Card><CardContent className="p-6"><ListSkeleton rows={5} /></CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-3">
        <h3 className="text-xl font-semibold">Build Management</h3>
        <div className="flex items-center gap-3">
          <Select value={visibilityFilter} onValueChange={(v) => setVisibilityFilter(v as any)}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Builds ({builds.length})</SelectItem>
              <SelectItem value="public">Public ({publicCount})</SelectItem>
              <SelectItem value="hidden">Hidden ({hiddenCount})</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="mr-2 h-4 w-4" />Add New Build</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingBuild ? 'Edit Build' : 'Add New Build'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label htmlFor="youtube_link">YouTube Link</Label>
                    <div className="relative">
                      <Input id="youtube_link" value={formData.youtube_link} onChange={(e) => setFormData({ ...formData, youtube_link: e.target.value })} onBlur={handleYouTubeBlur} placeholder="https://youtube.com/watch?v=..." className={ytFetching ? 'pr-10' : ''} />
                      {ytFetching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
                    </div>
                    {ytError && <p className="text-xs text-destructive mt-1">{ytError}</p>}
                  </div>
                  {formData.thumbnail_url && (
                    <div>
                      <Label>Thumbnail Preview</Label>
                      <img src={formData.thumbnail_url} alt="YouTube thumbnail" className="mt-1 rounded-md border border-border max-h-48 w-auto object-contain" />
                    </div>
                  )}
                  <div>
                    <Label htmlFor="title">Title *</Label>
                    <Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} />
                  </div>
                  <div>
                    <Label htmlFor="categories">Categories (comma-separated)</Label>
                    <Input id="categories" value={formData.categories} onChange={(e) => setFormData({ ...formData, categories: e.target.value })} placeholder="Castle, Medieval" />
                  </div>
                  <div>
                    <Label htmlFor="tags">Tags (comma-separated)</Label>
                    <Input id="tags" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} placeholder="creative, survival" />
                  </div>

                  {/* File Management in dialog */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border border-border bg-muted/30">
                    <div className="space-y-3">
                      <Label className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-primary" />Schematic File</Label>
                      {editingBuild?.schematic_file_url && !removeSchematic && !files.schematic ? (
                        <div className="flex items-center gap-2 p-3 rounded-md bg-primary/10 border border-primary/20 text-sm">
                          <FileText className="h-4 w-4 text-primary flex-shrink-0" />
                          <span className="text-foreground truncate flex-1 font-medium">Schematic attached</span>
                          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => document.getElementById('dialog-schematic-input')?.click()}>Replace</Button>
                          <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive" onClick={() => setRemoveSchematic(true)}><X className="h-3.5 w-3.5" /></Button>
                        </div>
                      ) : removeSchematic ? (
                        <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20 text-sm">
                          <span className="text-destructive flex-1">Will be removed on save</span>
                          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setRemoveSchematic(false)}>Undo</Button>
                        </div>
                      ) : null}
                      <div className="relative">
                        <input id="dialog-schematic-input" type="file" accept=".litematic,.schem,.schematic" className="hidden" onChange={(e) => { setFiles({ ...files, schematic: e.target.files?.[0] || null }); setRemoveSchematic(false); }} />
                        {!editingBuild?.schematic_file_url || removeSchematic || files.schematic ? (
                          <Button type="button" variant="outline" className="w-full h-20 border-dashed border-2 flex flex-col gap-1" onClick={() => document.getElementById('dialog-schematic-input')?.click()}>
                            <Upload className="h-5 w-5 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">{files.schematic ? files.schematic.name : 'Click to upload schematic'}</span>
                          </Button>
                        ) : null}
                      </div>
                      {files.schematic && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted p-2 rounded">
                          <FileText className="h-3 w-3" /><span className="truncate flex-1">{files.schematic.name}</span>
                          <Button type="button" variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => setFiles({ ...files, schematic: null })}><X className="h-3 w-3" /></Button>
                        </div>
                      )}
                    </div>
                    <div className="space-y-3">
                      <Label className="text-sm font-semibold flex items-center gap-2"><Globe className="h-4 w-4 text-primary" />World File</Label>
                      {editingBuild?.world_file_url && !removeWorld && !files.world ? (
                        <div className="flex items-center gap-2 p-3 rounded-md bg-primary/10 border border-primary/20 text-sm">
                          <Globe className="h-4 w-4 text-primary flex-shrink-0" />
                          <span className="text-foreground truncate flex-1 font-medium">World file attached</span>
                          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => document.getElementById('dialog-world-input')?.click()}>Replace</Button>
                          <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive" onClick={() => setRemoveWorld(true)}><X className="h-3.5 w-3.5" /></Button>
                        </div>
                      ) : removeWorld ? (
                        <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20 text-sm">
                          <span className="text-destructive flex-1">Will be removed on save</span>
                          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setRemoveWorld(false)}>Undo</Button>
                        </div>
                      ) : null}
                      <div className="relative">
                        <input id="dialog-world-input" type="file" accept=".zip,.rar,.7z" className="hidden" onChange={(e) => { setFiles({ ...files, world: e.target.files?.[0] || null }); setRemoveWorld(false); }} />
                        {!editingBuild?.world_file_url || removeWorld || files.world ? (
                          <Button type="button" variant="outline" className="w-full h-20 border-dashed border-2 flex flex-col gap-1" onClick={() => document.getElementById('dialog-world-input')?.click()}>
                            <Upload className="h-5 w-5 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">{files.world ? files.world.name : 'Click to upload world file'}</span>
                          </Button>
                        ) : null}
                      </div>
                      {files.world && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted p-2 rounded">
                          <Globe className="h-3 w-3" /><span className="truncate flex-1">{files.world.name}</span>
                          <Button type="button" variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => setFiles({ ...files, world: null })}><X className="h-3 w-3" /></Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {schematicParsing && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Parsing schematic...</div>}
                  {schematicResult && <p className="text-sm text-green-600 dark:text-green-400">✓ {schematicResult}</p>}
                  {schematicError && <p className="text-sm text-destructive">✗ {schematicError}</p>}
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={uploading || loading}>{uploading ? 'Uploading...' : editingBuild ? 'Update' : 'Create'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-3">
        {filteredBuilds.length === 0 ? (
          <Card><CardContent className="p-6 text-center text-muted-foreground">No builds found.</CardContent></Card>
        ) : (
          filteredBuilds.map(renderBuildCard)
        )}
      </div>
    </div>
  );
};
