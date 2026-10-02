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

const AdminAssetBulkUpload = ({ onUploaded }: { onUploaded?: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [category, setCategory] = useState(ASSET_CATEGORIES[0]);
  const [mcVersion, setMcVersion] = useState("");
  const [running, setRunning] = useState(false);
  const [previewGrid, setPreviewGrid] = useState<VoxelGrid | null>(null);
  const [cur, setCur] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const viewerRef = useRef<SchematicViewer3DHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const setRow = (index: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const reset = () => {
    rows.forEach((r) => r.thumbPreview && URL.revokeObjectURL(r.thumbPreview));
    setRows([]);
    setCur(null);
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
    setRows(list);
    setCur(list.length ? 0 : null);
  };

  const setThumb = (i: number, blob: Blob) => {
    setRows((prev) => prev.map((r, idx) => {
      if (idx !== i) return r;
      if (r.thumbPreview) URL.revokeObjectURL(r.thumbPreview);
      return { ...r, thumb: blob, thumbPreview: URL.createObjectURL(blob) };
    }));
  };

  // Load the current file into the viewer (parse once, then reuse).
  useEffect(() => {
    if (cur === null) return;
    const row = rows[cur];
    if (!row) { setCur(null); return; }
    setLoaded(false);
    if (row.grid) { setPreviewGrid(row.grid); return; }
    setPreviewGrid(null);
    let cancel = false;
    setRow(cur, { status: "working", message: "Reading…" });
    (async () => {
      try {
        const grid = await parseSchematic(await row.file.arrayBuffer(), detectFormat(row.file.name) || undefined);
        if (cancel) return;
        setRow(cur, { grid, status: "ready", message: `${grid.sizeX}×${grid.sizeY}×${grid.sizeZ}` });
        setPreviewGrid(grid);
      } catch (err) {
        if (!cancel) setRow(cur, { status: "error", message: err instanceof Error ? err.message : "Failed to read" });
      }
    })();
    return () => { cancel = true; };
  }, [cur, rows.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    if (cur === null) return;
    if (cur + 1 < rows.length) setCur(cur + 1);
    else { setCur(null); setPreviewGrid(null); }
  };

  const captureAndNext = async () => {
    if (cur === null) return;
    const blob = await viewerRef.current?.capturePNGBlob();
    if (blob) setThumb(cur, blob);
    next();
  };

  const removeRow = (i: number) => {
    const r = rows[i];
    if (r?.thumbPreview) URL.revokeObjectURL(r.thumbPreview);
    const remaining = rows.length - 1;
    setRows((prev) => prev.filter((_, idx) => idx !== i));
    if (cur === i) {
      setPreviewGrid(null);
      setLoaded(false);
      if (i >= remaining) setCur(null);
    } else if (cur !== null && i < cur) {
      setCur(cur - 1);
    }
  };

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

  const readyCount = rows.filter((r) => r.status === "ready").length;
  const allDone = rows.length > 0 && rows.every((r) => r.status === "done");
  const current = cur !== null ? rows[cur] : undefined;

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
            Pick files, set a thumbnail for each one (textures load before capture), then upload. Files already uploaded this session are skipped.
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

          {current && cur !== null && (
            <div className="space-y-2 rounded-xl border border-border p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium truncate">Thumbnail {cur + 1} of {rows.length}: {current.title}</span>
                <span className="text-muted-foreground flex items-center gap-1 flex-shrink-0">
                  {current.status === "error"
                    ? "Couldn't read file"
                    : loaded ? "Textures loaded"
                    : <><Loader2 className="h-3 w-3 animate-spin" /> Loading textures…</>}
                </span>
              </div>
              <div className="h-72 rounded-lg overflow-hidden border border-border bg-muted">
                {previewGrid && (
                  <SchematicViewer3D key={current.key} ref={viewerRef} grid={previewGrid} interactive hideBadge onLoaded={() => setLoaded(true)} />
                )}
              </div>
              <p className="text-[10px] text-muted-foreground">Drag to rotate, scroll to zoom, then capture — or choose your own image.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={captureAndNext} disabled={!loaded || current.status !== "ready"} className="flex-1">
                  <Camera className="h-3.5 w-3.5 mr-1" /> Use this angle
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <label className={`cursor-pointer ${current.status !== "ready" ? "pointer-events-none opacity-50" : ""}`}>
                    <ImageIcon className="h-3.5 w-3.5 mr-1" /> Choose image
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) { setThumb(cur, f); next(); }
                    }} />
                  </label>
                </Button>
                <Button size="sm" variant="ghost" onClick={next} disabled={current.status === "working"}>Skip</Button>
                <Button size="sm" variant="ghost" onClick={() => removeRow(cur)} className="text-destructive">
                  <X className="h-3.5 w-3.5 mr-1" /> Remove from batch
                </Button>
              </div>
            </div>
          )}

          {rows.length > 0 && (
            <div className="max-h-72 overflow-y-auto rounded-lg border border-border divide-y divide-border">
              {rows.map((row, i) => (
                <div key={row.key} className={`flex items-center gap-2 p-2 ${cur === i ? "bg-primary/10" : ""}`}>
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
                  {cur === null && !running && row.status !== "done" && (
                    <div className="flex gap-1 flex-shrink-0">
                      <Button size="icon" variant="ghost" className="h-7 w-7" title="Set thumbnail" onClick={() => setCur(i)}>
                        <Camera className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" title="Remove from batch" onClick={() => removeRow(i)}>
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {allDone ? (
            <Button variant="outline" onClick={reset} className="w-full h-9">Start a new batch</Button>
          ) : cur === null && rows.length > 0 && (
            <Button onClick={upload} disabled={running || readyCount === 0} className="w-full h-9">
              {running ? "Uploading…" : `Upload ${readyCount} asset${readyCount === 1 ? "" : "s"}`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminAssetBulkUpload;
