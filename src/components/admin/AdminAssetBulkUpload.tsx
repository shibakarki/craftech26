import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Check, Layers, Loader2, X } from "lucide-react";
import { ASSET_CATEGORIES } from "@/pages/Assets";
import SchematicViewer3D, { type SchematicViewer3DHandle } from "@/components/schematic-viewer/SchematicViewer3D";
import { detectFormat, parseSchematic, type VoxelGrid } from "@/lib/schematic/parser";

type RowStatus = "pending" | "working" | "done" | "error";

interface Row {
  file: File;
  title: string;
  status: RowStatus;
  message?: string;
}

const titleFromFile = (fileName: string) =>
  fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const AdminAssetBulkUpload = ({ onUploaded }: { onUploaded?: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [category, setCategory] = useState(ASSET_CATEGORIES[0]);
  const [mcVersion, setMcVersion] = useState("");
  const [running, setRunning] = useState(false);
  const [previewGrid, setPreviewGrid] = useState<VoxelGrid | null>(null);
  const viewerRef = useRef<SchematicViewer3DHandle>(null);

  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const setRow = (index: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const pickFiles = (files: FileList | null) => {
    const list = Array.from(files || []);
    setRows(list.map((file) => ({ file, title: titleFromFile(file.name), status: "pending" as RowStatus })));
  };

  const run = async () => {
    if (!user || !isAdmin || rows.length === 0) return;
    setRunning(true);
    let ok = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      setRow(i, { status: "working", message: "Analyzing…" });
      try {
        const buffer = await row.file.arrayBuffer();
        const fmt = detectFormat(row.file.name) || undefined;
        const grid = await parseSchematic(buffer, fmt);

        // Render a static thumbnail from the parsed grid.
        setPreviewGrid(grid);
        await sleep(1400);
        let thumbUrl = "";
        const blob = await viewerRef.current?.capturePNGBlob();
        if (blob) {
          const thumbFile = new File([blob], `${Date.now()}-${i}-render.png`, { type: "image/png" });
          setRow(i, { message: "Uploading thumbnail…" });
          thumbUrl = await uploadFile({
            bucket: "build-thumbnails",
            path: `assets/${Date.now()}-${i}-${thumbFile.name}`,
            file: thumbFile,
          });
        }

        setRow(i, { message: "Uploading file…" });
        const schematicUrl = await uploadFile({
          bucket: "schematic-files",
          path: `assets/${Date.now()}-${i}-${row.file.name}`,
          file: row.file,
        });

        const { error } = await supabase.from("assets").insert([{
          name: row.title.trim() || titleFromFile(row.file.name),
          category,
          tags: [],
          thumbnail_url: thumbUrl || null,
          schematic_file_url: schematicUrl,
          mc_version: mcVersion.trim() || null,
          width: grid.sizeX,
          height: grid.sizeY,
          length: grid.sizeZ,
          total_blocks: grid.totalBlocks,
          created_by: user.id,
        }]);
        if (error) throw error;

        ok++;
        setRow(i, { status: "done", message: `${grid.sizeX}×${grid.sizeY}×${grid.sizeZ} · ${grid.totalBlocks.toLocaleString()} blocks` });
      } catch (err) {
        console.error("Bulk asset upload failed:", err);
        setRow(i, { status: "error", message: err instanceof Error ? err.message : "Failed" });
      }
    }

    setPreviewGrid(null);
    setRunning(false);
    toast({ title: "Bulk upload finished", description: `${ok}/${rows.length} assets uploaded.` });
    onUploaded?.();
  };

  if (!user || !isAdmin) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!running) { setIsOpen(o); if (!o) setRows([]); } }}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Layers className="h-4 w-4 mr-2" /> Bulk Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Bulk Upload Assets</DialogTitle>
          <DialogDescription className="text-xs">
            Pick many schematics at once — each file name becomes the asset title, dimensions and thumbnail are generated automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Category (all files)</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ASSET_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="bulk-mc" className="text-xs">MC Version</Label>
              <Input id="bulk-mc" placeholder="1.21" value={mcVersion} onChange={(e) => setMcVersion(e.target.value)} className="h-8 text-sm" />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="bulk-files" className="text-xs">Schematic files</Label>
            <Input
              id="bulk-files"
              type="file"
              multiple
              accept=".litematic,.schem,.schematic,.nbt"
              disabled={running}
              onChange={(e) => pickFiles(e.target.files)}
              className="h-8 text-xs file:text-xs"
            />
          </div>

          {rows.length > 0 && (
            <div className="max-h-60 overflow-y-auto rounded-lg border border-border divide-y divide-border">
              {rows.map((row, i) => (
                <div key={`${row.file.name}-${i}`} className="flex items-center gap-2 p-2">
                  <div className="w-4 flex-shrink-0">
                    {row.status === "working" && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                    {row.status === "done" && <Check className="h-3.5 w-3.5 text-primary" />}
                    {row.status === "error" && <X className="h-3.5 w-3.5 text-destructive" />}
                  </div>
                  <Input
                    value={row.title}
                    disabled={running}
                    onChange={(e) => setRow(i, { title: e.target.value })}
                    className="h-7 text-xs"
                  />
                  <span className="text-[10px] text-muted-foreground w-40 truncate text-right">
                    {row.message || row.file.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Offscreen renderer used to capture static thumbnails */}
          {previewGrid && (
            <div className="h-40 rounded-xl overflow-hidden border border-border">
              <SchematicViewer3D ref={viewerRef} grid={previewGrid} interactive={false} hideBadge />
            </div>
          )}

          <Button onClick={run} disabled={running || rows.length === 0} className="w-full h-9">
            {running ? "Uploading…" : `Upload ${rows.length || ""} asset${rows.length === 1 ? "" : "s"}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminAssetBulkUpload;
