import { useEffect, useMemo, useRef, useState, lazy, Suspense, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Upload, Box, Sparkles, AlertTriangle, RotateCcw, Loader2,
  Boxes, FileBox, Layers, ChevronUp, ChevronDown,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import MaterialList from "@/components/MaterialList";
import {
  detectFormat, parseSchematic, type BlockFormat, type VoxelGrid,
} from "@/lib/schematic/parser";
import type { RenderSettings, SchematicViewer3DHandle } from "@/components/schematic-viewer/SchematicViewer3D";

const SchematicViewer3D = lazy(() => import("@/components/schematic-viewer/SchematicViewer3D"));

const MAX_BYTES = 5 * 1024 * 1024;

const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
};

type ViewState =
  | { kind: "empty" }
  | { kind: "loading"; progress: number; label: string }
  | { kind: "ready"; fileName: string; size: number; format: BlockFormat; grid: VoxelGrid }
  | { kind: "error"; message: string };

const DEFAULT_SETTINGS: RenderSettings = {
  ambient: 0.7, sun: 0.9, wireframe: false, shadows: false, grid: true, textures: true,
};

const SchematicViewerPage = () => {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [state, setState] = useState<ViewState>({ kind: "empty" });
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const viewerRef = useRef<SchematicViewer3DHandle>(null);
  const [buildId, setBuildId] = useState<string | undefined>(undefined);
  const [layerMode, setLayerMode] = useState(false);
  const [layerTop, setLayerTop] = useState(0);

  const gridHeight = state.kind === "ready" ? state.grid.sizeY : 0;

  // Reset the layer slider whenever a new schematic loads.
  useEffect(() => {
    if (state.kind === "ready") {
      setLayerTop(Math.max(0, state.grid.sizeY - 1));
      setLayerMode(false);
    }
  }, [state]);

  const presetFileUrl = params.get("file");

  // If this viewer was opened from a build's "View 3D" link, look up the
  // matching build row so MaterialList uses the exact same source (admin
  // edits + cached counts) as the build details page.
  useEffect(() => {
    let cancelled = false;
    setBuildId(undefined);
    if (!presetFileUrl) return;
    (async () => {
      const { data } = await supabase
        .from("builds")
        .select("id")
        .eq("schematic_file_url", presetFileUrl)
        .maybeSingle();
      if (!cancelled && data?.id) setBuildId(data.id);
    })();
    return () => { cancelled = true; };
  }, [presetFileUrl]);

  const processBuffer = useCallback(async (buffer: ArrayBuffer, fileName: string, format: BlockFormat) => {
    setState({ kind: "loading", progress: 30, label: "Parsing schematic…" });
    await new Promise((r) => setTimeout(r, 0));
    try {
      const grid = await parseSchematic(buffer, format);
      if (grid.totalBlocks === 0) {
        setState({ kind: "error", message: "Schematic appears to be empty." });
        return;
      }
      setState({ kind: "loading", progress: 80, label: "Building geometry…" });
      await new Promise((r) => setTimeout(r, 30));
      setState({ kind: "ready", fileName, size: buffer.byteLength, format, grid });
    } catch (err) {
      setState({ kind: "error", message: (err as Error).message || "Failed to parse file." });
    }
  }, []);

  // Attach file from URL ?file=
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!presetFileUrl) return;
      try {
        const url = new URL(presetFileUrl, window.location.origin);
        const fileName = decodeURIComponent(url.pathname.split("/").pop() || "schematic");
        const format = detectFormat(fileName);
        if (!format) {
          if (!cancelled) setState({ kind: "error", message: "Unsupported file extension in URL" });
          return;
        }
        setState({ kind: "loading", progress: 10, label: "Downloading file…" });
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error(`Failed to fetch file (${res.status})`);
        const buffer = await res.arrayBuffer();
        if (cancelled) return;
        await processBuffer(buffer, fileName, format);
      } catch (err) {
        if (!cancelled) setState({ kind: "error", message: (err as Error).message });
      }
    };
    run();
    return () => { cancelled = true; };
  }, [presetFileUrl, processBuffer]);

  const handleFile = async (file: File) => {
    if (file.size > MAX_BYTES) {
      toast({ title: "File too large", description: `Max ${MAX_BYTES / 1024 / 1024}MB allowed`, variant: "destructive" });
      return;
    }
    const format = detectFormat(file.name);
    if (!format) {
      toast({ title: "Unsupported file", description: "Use .litematic, .schem or .schematic", variant: "destructive" });
      return;
    }
    const buffer = await file.arrayBuffer();
    if (user) {
      void persistUpload(user.id, file, format).catch((err) => console.warn("Upload persist failed:", err));
    }
    await processBuffer(buffer, file.name, format);
  };

  const reset = () => setState({ kind: "empty" });

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void handleFile(f);
  };

  const dimensions = state.kind === "ready"
    ? `${state.grid.sizeX} × ${state.grid.sizeY} × ${state.grid.sizeZ}`
    : null;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24">
        <header className="mb-5 sm:mb-8 max-w-3xl">
          <Badge variant="secondary" className="mb-3 gap-1.5 rounded-full border border-primary/20 bg-primary/10 text-primary text-[10px] uppercase tracking-wider">
            <Sparkles className="h-3 w-3" /> 3D Viewer
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold font-minecraft text-primary tracking-wide">
            Minecraft Schematic 3D Viewer
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Drop a <code>.litematic</code>, <code>.schem</code> or <code>.schematic</code> file and explore it in 3D.
          </p>
        </header>

        <div className="space-y-4">
          {/* Drop zone — hide when opened from a URL */}
          {!presetFileUrl && (
            <Card className="rounded-2xl border-border/60 shadow-lg">
              <CardContent
                className={`p-4 transition-colors rounded-2xl ${dragOver ? "bg-primary/10" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <button
                  onClick={() => inputRef.current?.click()}
                  className="w-full flex flex-col items-center text-center gap-2 py-5 border-2 border-dashed rounded-xl transition-colors hover:border-primary/50 hover:bg-primary/5"
                >
                  <Upload className="h-6 w-6 text-primary" />
                  <p className="text-sm font-semibold">Drop file or click to browse</p>
                  <p className="text-xs text-muted-foreground">
                    .litematic · .schem · .schematic — max 5MB
                  </p>
                </button>
                <input
                  ref={inputRef} type="file" accept=".litematic,.schem,.schematic" className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFile(f);
                    e.target.value = "";
                  }}
                />
              </CardContent>
            </Card>
          )}

          {/* MAIN VIEWPORT */}
          <section className="space-y-4 min-w-0">
            {/* Top bar */}
            <Card className="rounded-2xl border-border/60 shadow-lg">
              <CardContent className="p-4 flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <FileBox className="h-5 w-5 text-primary" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {state.kind === "ready" ? state.fileName : "No file loaded"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {state.kind === "ready"
                      ? `${state.grid.totalBlocks.toLocaleString()} blocks · ${state.grid.palette.length} unique types`
                      : "Drop a schematic to begin"}
                  </p>
                </div>
                {state.kind === "ready" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={reset}
                    className="gap-1.5 rounded-full border border-accent/20 bg-accent/10 text-accent text-xs font-bold uppercase hover:bg-accent/20 hover:text-accent"
                  >
                    <RotateCcw className="h-4 w-4" /> New
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Viewport */}
            <div className="rounded-2xl overflow-hidden border border-border/60 bg-black/40 h-[70vh] min-h-[520px] w-full relative shadow-2xl group">
              {state.kind === "empty" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground gap-2 text-sm">
                  <Box className="h-10 w-10 opacity-50" />
                  <p>Upload a schematic to render it here.</p>
                </div>
              )}
              {state.kind === "loading" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-sm">{state.label}</p>
                  <Progress value={state.progress} className="h-2 w-full max-w-sm" />
                </div>
              )}
              {state.kind === "error" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
                  <AlertTriangle className="h-8 w-8 text-destructive" />
                  <p className="font-semibold">We couldn't read that file</p>
                  <p className="text-xs text-muted-foreground max-w-md">{state.message}</p>
                  <Button variant="outline" size="sm" onClick={reset} className="gap-1.5">
                    <RotateCcw className="h-4 w-4" /> Try again
                  </Button>
                </div>
              )}
              {state.kind === "ready" && (
                <Suspense fallback={
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" /> Loading 3D engine…
                  </div>
                }>
                  <SchematicViewer3D
                    ref={viewerRef}
                    grid={state.grid}
                    settings={DEFAULT_SETTINGS}
                    layerRange={layerMode ? [0, layerTop] : undefined}
                    hideBadge
                  />
                </Suspense>
              )}

              {/* Docked layer controls — inside the viewport */}
              {state.kind === "ready" && gridHeight > 1 && (
                <div className="absolute top-3 left-3 right-3 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md px-4 py-2.5">
                  <div className="flex items-center gap-2.5 shrink-0">
                    <Switch id="layer-mode" checked={layerMode} onCheckedChange={setLayerMode} />
                    <Label
                      htmlFor="layer-mode"
                      className="text-[11px] font-bold uppercase tracking-wide text-white cursor-pointer"
                    >
                      Layer view
                    </Label>
                  </div>
                  {layerMode && (
                    <>
                      <span className="hidden sm:block h-6 w-px bg-white/10" />
                      <div className="flex-1 min-w-0 flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded-lg border-white/15 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                            disabled={layerTop <= 0}
                            onClick={() => setLayerTop((t) => Math.max(0, t - 1))}
                            aria-label="Show fewer layers"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded-lg border-white/15 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                            disabled={layerTop >= gridHeight - 1}
                            onClick={() => setLayerTop((t) => Math.min(gridHeight - 1, t + 1))}
                            aria-label="Show more layers"
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                        </div>
                        <Slider
                          value={[layerTop]}
                          min={0}
                          max={Math.max(0, gridHeight - 1)}
                          step={1}
                          onValueChange={(v) => setLayerTop(v[0])}
                          className="flex-1"
                        />
                        <span className="text-[11px] font-mono text-white bg-white/10 border border-white/10 rounded px-2 py-1 whitespace-nowrap">
                          Y: 1–{layerTop + 1}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Canvas overlays */}
              {state.kind === "ready" && (
                <>
                  {/* Tip — top right, below the layer bar */}
                  <p className="absolute right-3 top-[4.5rem] hidden lg:block text-[10px] text-white/70 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full opacity-70 transition-opacity group-hover:opacity-100">
                    Tip: drag to rotate · scroll to zoom · right-click drag to pan
                  </p>

                  {/* Build stats — bottom right */}
                  <div className="absolute bottom-3 right-3 w-[210px] rounded-xl border border-white/10 bg-black/65 backdrop-blur-md p-3 space-y-1.5 text-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="h-4 w-1.5 rounded-full bg-primary" />
                      <span className="font-minecraft text-sm text-primary tracking-wide">Build stats</span>
                      <Boxes className="h-3.5 w-3.5 text-primary/60 ml-auto" />
                    </div>
                    <Row k="Size" v={dimensions!} />
                    <Row k="Blocks" v={state.grid.totalBlocks.toLocaleString()} />
                    <Row k="Unique types" v={String(state.grid.palette.length)} />
                    <Row k="Format" v={state.format} />
                    <Row k="File size" v={formatBytes(state.size)} />
                  </div>

                  {/* Materials — bottom left */}
                  {presetFileUrl && (
                    <div className="absolute bottom-3 left-3 w-[min(92vw,380px)] hidden sm:block">
                      <MaterialList
                        schematicUrl={presetFileUrl}
                        buildTitle={state.fileName}
                        buildId={buildId}
                        hideView3D
                        minimal
                        scrollHeightClass="h-[clamp(140px,28vh,340px)]"
                        className="!bg-black/65 backdrop-blur-md border border-white/10 text-white"
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Materials — stacked below the canvas on small screens */}
            {state.kind === "ready" && presetFileUrl && (
              <div className="sm:hidden">
                <MaterialList
                  schematicUrl={presetFileUrl}
                  buildTitle={state.fileName}
                  buildId={buildId}
                  hideView3D
                  minimal
                  scrollHeightClass="h-[clamp(160px,35vh,320px)]"
                />
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between text-xs">
    <span className="text-muted-foreground">{k}</span>
    <span className="font-medium tabular-nums">{v}</span>
  </div>
);

async function persistUpload(userId: string, file: File, format: BlockFormat) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-150);
  const path = `${userId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
  const { error: upErr } = await supabase.storage
    .from("schematic-viewer")
    .upload(path, file, { upsert: false, contentType: "application/octet-stream" });
  if (upErr) throw upErr;
  const { error: insertErr } = await supabase.from("schematic_viewer_files").insert({
    user_id: userId,
    file_name: file.name.slice(0, 200),
    storage_path: path,
    file_size: file.size,
    format,
  });
  if (insertErr) {
    await supabase.storage.from("schematic-viewer").remove([path]);
    throw insertErr;
  }
}

export default SchematicViewerPage;