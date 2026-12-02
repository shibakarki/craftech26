import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import ToolkitStage, { type ToolkitStageHandle } from "@/components/ToolkitStage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useFileUpload } from "@/hooks/useFileUpload";
import { ASSET_CATEGORIES } from "@/pages/Assets";
import AssetThumbnail from "@/components/assets/AssetThumbnail";

export interface EditableAsset {
  id: string;
  name: string;
  description: string | null;
  category: string;
  tags: string[] | null;
  mc_version: string | null;
  width: number | null;
  height: number | null;
  length: number | null;
  total_blocks: number;
  thumbnail_url: string | null;
  schematic_file_url?: string | null;
  is_public: boolean;
}

interface Props {
  asset: EditableAsset | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const AssetEditDialog = ({ asset, open, onOpenChange, onSaved }: Props) => {
  const { toast } = useToast();
  const { uploadFile } = useFileUpload();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditableAsset | null>(asset);
  const [tags, setTags] = useState("");
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [show3d, setShow3d] = useState(false);
  const [loaded3d, setLoaded3d] = useState(false);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const stageRef = useRef<ToolkitStageHandle>(null);
  useEffect(() => { setShow3d(false); setLoaded3d(false); setThumbPreview(null); }, [asset?.id]);
  useEffect(() => () => { if (thumbPreview) URL.revokeObjectURL(thumbPreview); }, [thumbPreview]);
  const captureAngle = async () => {
    const blob = await stageRef.current?.capture();
    if (!blob) { toast({ title: "Nothing to capture yet", variant: "destructive" }); return; }
    setThumbFile(new File([blob], `${Date.now()}-render.png`, { type: "image/png" }));
    setThumbPreview(URL.createObjectURL(blob));
    toast({ title: "Thumbnail set", description: "Save changes to apply it." });
  };

  useEffect(() => {
    setForm(asset);
    setTags((asset?.tags || []).join(", "));
    setThumbFile(null);
  }, [asset]);

  if (!form) return null;

  const set = <K extends keyof EditableAsset>(key: K, value: EditableAsset[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const numOrNull = (v: string) => (v.trim() === "" ? null : parseInt(v, 10));

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      let thumbnailUrl = form.thumbnail_url;
      if (thumbFile) {
        thumbnailUrl = await uploadFile({
          bucket: "build-thumbnails",
          path: `assets/${form.id}-${Date.now()}-${thumbFile.name}`,
          file: thumbFile,
        });
      }

      const { error } = await supabase
        .from("assets")
        .update({
          name: form.name.trim(),
          description: form.description?.trim() || null,
          category: form.category,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          mc_version: form.mc_version?.trim() || null,
          width: form.width,
          height: form.height,
          length: form.length,
          total_blocks: form.total_blocks || 0,
          thumbnail_url: thumbnailUrl,
          is_public: form.is_public,
        })
        .eq("id", form.id);
      if (error) throw error;

      toast({ title: "Asset updated", description: form.name });
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not save asset.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Edit asset</DialogTitle>
          <DialogDescription className="text-xs">Update the details shown on the assets page.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="edit-name" className="text-xs">Name *</Label>
              <Input id="edit-name" value={form.name} onChange={(e) => set("name", e.target.value)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Category</Label>
              <Select value={form.category} onValueChange={(v) => set("category", v)}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ASSET_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="edit-desc" className="text-xs">Description</Label>
            <Textarea
              id="edit-desc"
              value={form.description || ""}
              onChange={(e) => set("description", e.target.value)}
              className="min-h-[60px] text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="edit-tags" className="text-xs">Tags</Label>
              <Input id="edit-tags" value={tags} onChange={(e) => setTags(e.target.value)} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-mc" className="text-xs">MC Version</Label>
              <Input id="edit-mc" value={form.mc_version || ""} onChange={(e) => set("mc_version", e.target.value)} className="h-8 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label htmlFor="edit-w" className="text-xs">Width</Label>
              <Input id="edit-w" type="number" value={form.width ?? ""} onChange={(e) => set("width", numOrNull(e.target.value))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-h" className="text-xs">Height</Label>
              <Input id="edit-h" type="number" value={form.height ?? ""} onChange={(e) => set("height", numOrNull(e.target.value))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-l" className="text-xs">Length</Label>
              <Input id="edit-l" type="number" value={form.length ?? ""} onChange={(e) => set("length", numOrNull(e.target.value))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-b" className="text-xs">Blocks</Label>
              <Input id="edit-b" type="number" value={form.total_blocks ?? 0} onChange={(e) => set("total_blocks", numOrNull(e.target.value) ?? 0)} className="h-8 text-sm" />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="edit-thumb" className="text-xs">Replace thumbnail</Label>
            <div className="flex gap-2">
              <Input id="edit-thumb" type="file" accept="image/*" onChange={(e) => { setThumbFile(e.target.files?.[0] || null); setThumbPreview(null); }} className="h-8 text-xs file:text-xs" />
              {form.schematic_file_url && (
                <Button type="button" size="sm" variant="outline" className="h-8 flex-shrink-0" onClick={() => setShow3d((v) => !v)}>
                  <Camera className="h-3.5 w-3.5 mr-1" /> {show3d ? "Hide 3D" : "From 3D view"}
                </Button>
              )}
            </div>
          </div>
          {show3d && form.schematic_file_url && (
            <div className="space-y-2">
              <ToolkitStage ref={stageRef} url={form.schematic_file_url} onLoaded={() => setLoaded3d(true)} className="h-80" />
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" onClick={captureAngle} disabled={!loaded3d}>
                  <Camera className="h-3.5 w-3.5 mr-1" /> Use this angle
                </Button>
                {thumbPreview && <AssetThumbnail src={thumbPreview} alt="New thumbnail" eager className="h-12 w-auto aspect-video rounded" />}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving || !form.name.trim()}>{saving ? "Saving…" : "Save changes"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AssetEditDialog;
