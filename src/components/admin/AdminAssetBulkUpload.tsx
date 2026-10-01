import { useEffect, useRef, useState } from "react";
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
import { Camera, Check, ImageIcon, Layers, Loader2, X } from "lucide-react";
import { ASSET_CATEGORIES } from "@/pages/Assets";
import SchematicViewer3D, { type SchematicViewer3DHandle } from "@/components/schematic-viewer/SchematicViewer3D";
import { detectFormat, parseSchematic, type VoxelGrid } from "@/lib/schematic/parser";

type RowStatus = "pending" | "working" | "ready" | "done" | "error";

interface Row {
  file: File;
  key: string;
  title: string;
  status: RowStatus;
  message?: string;
  grid?: VoxelGrid;
  thumb?: Blob;
  thumbPreview?: string;
}

const SESSION_KEY = "bulk-uploaded-assets";
const fileKey = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
const getUploaded = (): Set<string> => {
  try { return new Set(JSON.parse(sessionStorage.getItem(SESSION_KEY) || "[]")); } catch { return new Set(); }
};
const markUploaded = (keys: string[]) => {
  const s = getUploaded();
  keys.forEach((k) => s.add(k));
  sessionStorage.setItem(SESSION_KEY, JSON.stringify([...s]));
};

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
  const [editing, setEditing] = useState<number | null>(null);
  const viewerRef = useRef<SchematicViewer3DHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const setRow = (index: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  useEffect(() => () => rows.forEach((r) => r.thumbPreview && URL.revokeObjectURL(r.thumbPreview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => {
    rows.forEach((r) => r.thumbPreview && URL.revokeObjectURL(r.thumbPreview));
    setRows([]);
    setEditing(null);
    setPreviewGrid(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const pickFiles = (files: FileList | null) => {
    const uploaded = getUploaded();
    const seen = new Set<string>();
    const list: Row[] = [];
    let skipped = 0;
    Array.from(files || []).forEach((file) => {
      const key = fileKey(file);
      if (uploaded.has(key) || seen.has(key)) { skipped++; return; }
      seen.add(key);
      list.push({ file, key, title: titleFromFile(file.name), status: "pending" });
    });
    if (skipped) {
      toast({ title: "Duplicates skipped", description: `${skipped} file${skipped === 1 ? " was" : "s were"} already uploaded this session.`, variant: "destructive" });
    }
    setEditing(null);
    setRows(list);
  };

  const setThumb = (i: number, blob: Blob) => {
    setRows((prev) => prev.map((r, idx) => {
      if (idx !== i) return r;
      if (r.thumbPreview) URL.revokeObjectURL(r.thumbPreview);
      return { ...r, thumb: blob, thumbPreview: URL.createObjectURL(blob) };
    }));
  };

  // Step 1: parse each file and auto-render a thumbnail for review.
  const prepare = async () => {
    setRunning(true);
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.status === "ready" || row.status === "done") continue;
      setRow(i, { status: "working", message: "Rendering…" });
      try {
        const buffer = await row.file.arrayBuffer();
        const grid = await parseSchematic(buffer, detectFormat(row.file.name) || undefined);
        setPreviewGrid(grid);
        await sleep(1400);
        const blob = await viewerRef.current?.capturePNGBlob();
        setRow(i, { grid, status: "ready", message: `${grid.sizeX}×${grid.sizeY}×${grid.sizeZ}` });
        if (blob) setThumb(i, blob);
      } catch (err) {
        setRow(i, { status: "error", message: err instanceof Error ? err.message : "Failed to read" });
      }
    }
    setPreviewGrid(null);
    setRunning(false);
  };

  const openEditor = (i: number) => {
    const g = rows[i].grid;
    if (!g) return;
    setEditing(i);
    setPreviewGrid(g);
  };

  const captureCurrent = async () => {
    if (editing === null) return;
    const blob = await viewerRef.current?.capturePNGBlob();
    if (blob) setThumb(editing, blob);
    setEditing(null);
    setPreviewGrid(null);
  };

  // Step 2: upload everything that is ready.
  const upload = async () => {
    if (!user || !isAdmin) return;
    setRunning(true);
    let ok = 0;
    const doneKeys: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.status !== "ready" || !row.grid) continue;
      const grid = row.grid;
      setRow(i, { status: "working", message: "Uploading…" });
      try {
        let thumbUrl = "";
        if (row.thumb) {
          const ext = row.thumb.type.split("/")[1] || "png";
          thumbUrl = await uploadFile({
            bucket: "build-thumbnails",
            path: `assets/${Date.now()}-${i}-thumb.${ext}`,
            file: new File([row.thumb], `thumb.${ext}`, { type: row.thumb.type || "image/png" }),
          });
        }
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
        doneKeys.push(row.key);
        setRow(i, { status: "done", message: `${grid.totalBlocks.toLocaleString()} blocks` });
      } catch (err) {
        console.error("Bulk asset upload failed:", err);
        setRow(i, { status: "error", message: err instanceof Error ? err.message : "Failed" });
      }
    }

    markUploaded(doneKeys);
    setRunning(false);
    toast({ title: "Bulk upload finished", description: `${ok} asset${ok === 1 ? "" : "s"} uploaded.` });
    onUploaded?.();
  };

  if (!user || !isAdmin) return null;

  const pendingCount = rows.filter((r) => r.status === "pending" || r.status === "error").length;
  const readyCount = rows.filter((r) => r.status === "ready").length;
  const allDone = rows.length > 0 && rows.every((r) => r.status === "done");

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!running) { setIsOpen(o); if (!o) reset(); } }}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Layers className="h-4 w-4 mr-2" /> Bulk Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Bulk Upload Assets</DialogTitle>
          <DialogDescription className="text-xs">
            1. Pick files · 2. Generate & review thumbnails · 3. Upload. Files already uploaded this session are skipped.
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
              ref={fileInputRef}
              type="file"
              multiple
              accept=".litematic,.schem,.schematic,.nbt"
              disabled={running}
              onChange={(e) => pickFiles(e.target.files)}
              className="h-8 text-xs file:text-xs"
            />
          </div>

          {rows.length > 0 && (
            <div className="max-h-80 overflow-y-auto rounded-lg border border-border divide-y divide-border">
              {rows.map((row, i) => (
                <div key={row.key} className={`flex items-center gap-2 p-2 ${editing === i ? "bg-primary/10" : ""}`}>
                  <div className="w-4 flex-shrink-0">
                    {row.status === "working" && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                    {row.status === "done" && <Check className="h-3.5 w-3.5 text-primary" />}
                    {row.status === "error" && <X className="h-3.5 w-3.5 text-destructive" />}
                  </div>
                  <div className="w-20 aspect-video flex-shrink-0 rounded bg-muted overflow-hidden flex items-center justify-center">
                    {row.thumbPreview
                      ? <img src={row.thumbPreview} alt="" className="w-full h-full object-cover" />
                      : <ImageIcon className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <Input
                      value={row.title}
                      disabled={running || row.status === "done"}
                      onChange={(e) => setRow(i, { title: e.target.value })}
                      className="h-7 text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground truncate">{row.message || row.file.name}</p>
                  </div>
                  {row.status === "ready" && (
                    <div className="flex gap-1 flex-shrink-0">
                      <Button size="icon" variant="ghost" className="h-7 w-7" title="Re-capture from 3D view" disabled={running} onClick={() => openEditor(i)}>
                        <Camera className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" title="Choose image" disabled={running} asChild>
                        <label className="cursor-pointer">
                          <ImageIcon className="h-3.5 w-3.5" />
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setThumb(i, f);
                            e.target.value = "";
                          }} />
                        </label>
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {previewGrid && (
            <div className="space-y-2">
              <div className={`${editing !== null ? "h-72" : "h-40"} rounded-xl overflow-hidden border border-border`}>
                <SchematicViewer3D ref={viewerRef} grid={previewGrid} interactive={editing !== null} hideBadge />
              </div>
              {editing !== null && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={captureCurrent} className="flex-1"><Camera className="h-3.5 w-3.5 mr-1" /> Use this angle</Button>
                  <Button size="sm" variant="outline" onClick={() => { setEditing(null); setPreviewGrid(null); }}>Cancel</Button>
                </div>
              )}
            </div>
          )}

          {allDone ? (
            <Button variant="outline" onClick={reset} className="w-full h-9">Start a new batch</Button>
          ) : pendingCount > 0 ? (
            <Button onClick={prepare} disabled={running || editing !== null} className="w-full h-9">
              {running ? "Rendering thumbnails…" : `Generate thumbnails (${pendingCount})`}
            </Button>
          ) : (
            <Button onClick={upload} disabled={running || readyCount === 0 || editing !== null} className="w-full h-9">
              {running ? "Uploading…" : `Upload ${readyCount} asset${readyCount === 1 ? "" : "s"}`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminAssetBulkUpload;
