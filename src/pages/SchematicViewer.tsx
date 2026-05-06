import { useEffect, useMemo, useRef, useState, lazy, Suspense, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  Upload, Box, Sparkles, AlertTriangle, RotateCcw, Loader2,
  Boxes, Image as ImageIcon, Settings2, Layers, FileBox,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import IsometricBlockIcon from "@/components/IsometricBlockIcon";
import {
  detectFormat, parseSchematic, type BlockFormat, type VoxelGrid,
} from "@/lib/schematic/parser";
import { onTextureLoad } from "@/lib/schematic/textures";
import { onModelLoad } from "@/lib/schematic/mcModel";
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
  const [settings, setSettings] = useState<RenderSettings>(DEFAULT_SETTINGS);
  const [texStats, setTexStats] = useState({ loaded: 0, failed: 0 });
  const [modelStats, setModelStats] = useState({ loaded: 0, failed: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const viewerRef = useRef<SchematicViewer3DHandle>(null);

  const presetFileUrl = params.get("file");

  // Track texture loads while a build is shown.
  useEffect(() => {
    if (state.kind !== "ready") return;
    setTexStats({ loaded: 0, failed: 0 });
    const off = onTextureLoad(({ ok }) => {
      setTexStats((s) => ({
        loaded: s.loaded + (ok ? 1 : 0),
        failed: s.failed + (ok ? 0 : 1),
      }));
    });
    return () => { off(); };
  }, [state.kind, state.kind === "ready" ? state.fileName : ""]);

  useEffect(() => {
    if (state.kind !== "ready") return;
    setModelStats({ loaded: 0, failed: 0 });
    const off = onModelLoad(({ ok }) => {
      setModelStats((s) => ({
        loaded: s.loaded + (ok ? 1 : 0),
        failed: s.failed + (ok ? 0 : 1),
      }));
    });
    return () => { off(); };
  }, [state.kind, state.kind === "ready" ? state.fileName : ""]);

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

  const sortedPalette = useMemo(() => {
    if (state.kind !== "ready") return [];
    return Array.from(state.grid.counts.entries())
      .sort((a, b) => b[1] - a[1]);
  }, [state]);

  const updateSetting = <K extends keyof RenderSettings>(k: K, v: RenderSettings[K]) =>
    setSettings((s) => ({ ...s, [k]: v }));

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24">
        <header className="mb-4 sm:mb-6 max-w-3xl">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <Sparkles className="h-3 w-3" /> 3D Viewer
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold font-minecraft text-primary">
            Minecraft Schematic 3D Viewer
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Drop a <code>.litematic</code>, <code>.schem</code> or <code>.schematic</code> file and explore it in 3D.
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          {/* SIDEBAR */}
          <aside className="space-y-4">
            {/* Drop zone */}
            <Card>
              <CardContent
                className={`p-4 transition-colors ${dragOver ? "bg-primary/10" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <button
                  onClick={() => inputRef.current?.click()}
                  className="w-full flex flex-col items-center text-center gap-2 py-4 border-2 border-dashed rounded-lg hover:border-primary/50"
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

            {/* Stats */}
            {state.kind === "ready" && (
              <Card>
                <CardContent className="p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold mb-1">
                    <Boxes className="h-4 w-4 text-primary" /> Build stats
                  </div>
                  <Row k="Size" v={dimensions!} />
                  <Row k="Blocks" v={state.grid.totalBlocks.toLocaleString()} />
                  <Row k="Unique types" v={String(state.grid.palette.length)} />
                  <Row k="Format" v={state.format} />
                  <Row k="File size" v={formatBytes(state.size)} />
                </CardContent>
              </Card>
            )}

            {/* Render settings */}
            {state.kind === "ready" && (
              <Card>
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Settings2 className="h-4 w-4 text-primary" /> Render settings
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Ambient light: {settings.ambient.toFixed(2)}</Label>
                    <Slider value={[settings.ambient]} min={0} max={2} step={0.05}
                      onValueChange={([v]) => updateSetting("ambient", v)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Sun intensity: {settings.sun.toFixed(2)}</Label>
                    <Slider value={[settings.sun]} min={0} max={2} step={0.05}
                      onValueChange={([v]) => updateSetting("sun", v)} />
                  </div>
                  <Toggle label="Textures" v={settings.textures} on={(v) => updateSetting("textures", v)} />
                  <Toggle label="Wireframe" v={settings.wireframe} on={(v) => updateSetting("wireframe", v)} />
                  <Toggle label="Shadows" v={settings.shadows} on={(v) => updateSetting("shadows", v)} />
                  <Toggle label="Grid floor" v={settings.grid} on={(v) => updateSetting("grid", v)} />
                  <Button variant="outline" size="sm" className="w-full gap-1.5"
                    onClick={() => viewerRef.current?.exportPNG(`${state.fileName}.png`)}>
                    <ImageIcon className="h-4 w-4" /> Export PNG
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Block palette */}
            {state.kind === "ready" && (
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                    <Layers className="h-4 w-4 text-primary" /> Block palette
                    <Badge variant="secondary" className="text-[10px] ml-auto">{sortedPalette.length}</Badge>
                  </div>
                  <ScrollArea className="h-[280px] pr-2">
                    <div className="space-y-1">
                      {sortedPalette.map(([id, count]) => (
                        <div key={id} className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/40">
                          <IsometricBlockIcon blockId={id} size={28} />
                          <span className="text-xs flex-1 truncate">
                            {id.replace(/^minecraft:/, "").replace(/_/g, " ")}
                          </span>
                          <span className="text-xs font-semibold tabular-nums">{count.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </aside>

          {/* MAIN VIEWPORT */}
          <section className="space-y-3">
            {/* Top bar */}
            <Card>
              <CardContent className="p-3 flex items-center gap-3">
                <FileBox className="h-5 w-5 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {state.kind === "ready" ? state.fileName : "No file loaded"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {state.kind === "ready"
                      ? `Models: ${modelStats.loaded}/${state.grid.palette.length} · Textures: ${texStats.loaded}${texStats.failed ? ` (${texStats.failed} missing)` : ""}`
                      : "Drop a schematic to begin"}
                  </p>
                </div>
                {state.kind === "ready" && (
                  <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5">
                    <RotateCcw className="h-4 w-4" /> New
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Viewport */}
            <div className="rounded-xl overflow-hidden border bg-muted/40 aspect-[16/10] sm:aspect-[16/9] w-full relative">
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
                  <SchematicViewer3D ref={viewerRef} grid={state.grid} settings={settings} />
                </Suspense>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Tip: drag to rotate · scroll to zoom · right-click drag to pan.
            </p>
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

const Toggle = ({ label, v, on }: { label: string; v: boolean; on: (v: boolean) => void }) => (
  <div className="flex items-center justify-between">
    <Label className="text-xs">{label}</Label>
    <Switch checked={v} onCheckedChange={on} />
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