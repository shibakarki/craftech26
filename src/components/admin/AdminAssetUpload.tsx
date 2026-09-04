import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Plus, Send } from "lucide-react";
import UploadProgressBar from "@/components/UploadProgressBar";
import { ASSET_CATEGORIES } from "@/pages/Assets";
import SchematicViewer3D, { type SchematicViewer3DHandle } from "@/components/schematic-viewer/SchematicViewer3D";
import { detectFormat, parseSchematic, type VoxelGrid } from "@/lib/schematic/parser";

const AdminAssetUpload = ({ onUploaded }: { onUploaded?: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(ASSET_CATEGORIES[0]);
  const [tags, setTags] = useState("");
  const [mcVersion, setMcVersion] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [length, setLength] = useState("");
  const [totalBlocks, setTotalBlocks] = useState("");
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [gallery, setGallery] = useState<File[]>([]);
  const [schematic, setSchematic] = useState<File | null>(null);
  const [grid, setGrid] = useState<VoxelGrid | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [complete, setComplete] = useState(false);
  const viewerRef = useRef<SchematicViewer3DHandle>(null);

  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const reset = () => {
    setName(""); setDescription(""); setCategory(ASSET_CATEGORIES[0]); setTags("");
    setMcVersion(""); setWidth(""); setHeight(""); setLength(""); setTotalBlocks("");
    setThumbnail(null); setGallery([]); setSchematic(null); setGrid(null);
    setProgress(0); setComplete(false);
  };

  const handleSchematicSelect = async (file: File | null) => {
    setSchematic(file);
    setGrid(null);
    if (!file) return;
    setAnalyzing(true);
    try {
      const buffer = await file.arrayBuffer();
      const fmt = detectFormat(file.name) || undefined;
      const g = await parseSchematic(buffer, fmt);
      setGrid(g);
      setWidth(String(g.sizeX));
      setHeight(String(g.sizeY));
      setLength(String(g.sizeZ));
      setTotalBlocks(String(g.totalBlocks));
      if (!name.trim()) {
        setName(file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
      }
      toast({ title: "Schematic analyzed", description: `${g.sizeX}×${g.sizeY}×${g.sizeZ} · ${g.totalBlocks.toLocaleString()} blocks` });
    } catch (err) {
      console.error("Failed to analyze schematic:", err);
      toast({ title: "Could not analyze file", description: "Fill in dimensions manually.", variant: "destructive" });
    } finally {
      setAnalyzing(false);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !name.trim()) return;
    setUploading(true);
    setProgress(0);
    setComplete(false);
    try {
      const steps = (schematic ? 1 : 0) + 1 + gallery.length + 1;
      let done = 0;
      const bump = () => { done++; setProgress((done / steps) * 100); };

      let schematicUrl = "";
      if (schematic) {
        schematicUrl = await uploadFile({
          bucket: "schematic-files",
          path: `assets/${Date.now()}-${schematic.name}`,
          file: schematic,
        });
        bump();
      }

      let thumbUrl = "";
      let thumbFile: File | null = thumbnail;
      if (!thumbFile && grid && viewerRef.current) {
        const blob = await viewerRef.current.capturePNGBlob();
        if (blob) thumbFile = new File([blob], `${Date.now()}-render.png`, { type: "image/png" });
      }
      if (thumbFile) {
        thumbUrl = await uploadFile({
          bucket: "build-thumbnails",
          path: `assets/${Date.now()}-${thumbFile.name}`,
          file: thumbFile,
        });

        bump();
      }

      const { data: asset, error } = await supabase
        .from("assets")
        .insert([{
          name: name.trim(),
          description: description.trim() || null,
          category,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          thumbnail_url: thumbUrl || null,
          schematic_file_url: schematicUrl || null,
          mc_version: mcVersion.trim() || null,
          width: width ? parseInt(width, 10) : null,
          height: height ? parseInt(height, 10) : null,
          length: length ? parseInt(length, 10) : null,
          total_blocks: totalBlocks ? parseInt(totalBlocks, 10) : 0,
          created_by: user.id,
        }])
        .select()
        .single();
      if (error) throw error;
      bump();

      for (let i = 0; i < gallery.length; i++) {
        const url = await uploadFile({
          bucket: "build-thumbnails",
          path: `assets/gallery/${asset.id}-${Date.now()}-${i}-${gallery[i].name}`,
          file: gallery[i],
        });
        await supabase.from("asset_images").insert({ asset_id: asset.id, image_url: url, display_order: i });
        bump();
      }

      setProgress(100);
      setComplete(true);
      toast({ title: "Asset uploaded", description: name.trim() });
      reset();
      setIsOpen(false);
      onUploaded?.();
    } catch (err) {
      console.error("Error uploading asset:", err);
      toast({ title: "Upload failed", description: "Could not upload asset.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  if (!user || !isAdmin) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" /> Upload Asset
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Upload Asset</DialogTitle>
          <DialogDescription className="text-xs">
            Small reusable build components (trees, roofs, statues…).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="asset-name" className="text-xs">Name *</Label>
              <Input id="asset-name" value={name} onChange={(e) => setName(e.target.value)} className="h-8 text-sm" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ASSET_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="asset-desc" className="text-xs">Description</Label>
            <Textarea id="asset-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[60px] text-sm resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="asset-tags" className="text-xs">Tags</Label>
              <Input id="asset-tags" placeholder="oak, custom" value={tags} onChange={(e) => setTags(e.target.value)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="asset-mc" className="text-xs">MC Version</Label>
              <Input id="asset-mc" placeholder="1.21" value={mcVersion} onChange={(e) => setMcVersion(e.target.value)} className="h-8 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label htmlFor="asset-w" className="text-xs">Width</Label>
              <Input id="asset-w" type="number" value={width} onChange={(e) => setWidth(e.target.value)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="asset-h" className="text-xs">Height</Label>
              <Input id="asset-h" type="number" value={height} onChange={(e) => setHeight(e.target.value)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="asset-l" className="text-xs">Length</Label>
              <Input id="asset-l" type="number" value={length} onChange={(e) => setLength(e.target.value)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="asset-b" className="text-xs">Blocks</Label>
              <Input id="asset-b" type="number" value={totalBlocks} onChange={(e) => setTotalBlocks(e.target.value)} className="h-8 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="asset-thumb" className="text-xs">Thumbnail (optional)</Label>
              <Input id="asset-thumb" type="file" accept="image/*" onChange={(e) => setThumbnail(e.target.files?.[0] || null)} className="h-8 text-xs file:text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="asset-gallery" className="text-xs">Gallery Images</Label>
              <Input id="asset-gallery" type="file" accept="image/*" multiple onChange={(e) => setGallery(Array.from(e.target.files || []))} className="h-8 text-xs file:text-xs" />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="asset-file" className="text-xs">Schematic (.litematic/.schem/.nbt)</Label>
            <Input id="asset-file" type="file" accept=".litematic,.schem,.schematic,.nbt" onChange={(e) => handleSchematicSelect(e.target.files?.[0] || null)} className="h-8 text-xs file:text-xs" />
            {analyzing && (
              <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" /> Analyzing schematic…
              </p>
            )}
          </div>

          {grid && (
            <div className="space-y-1">
              <Label className="text-xs">3D preview {!thumbnail && "(used as thumbnail)"}</Label>
              <div className="h-56 rounded-xl overflow-hidden border border-border">
                <SchematicViewer3D ref={viewerRef} grid={grid} interactive hideBadge />
              </div>
            </div>
          )}


          {uploading && <UploadProgressBar progress={progress} isComplete={complete} label="Uploading asset…" />}

          <Button type="submit" disabled={uploading || !name.trim()} className="w-full h-9">
            <Send className="h-3.5 w-3.5 mr-2" />
            {uploading ? "Uploading..." : "Upload Asset"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminAssetUpload;
