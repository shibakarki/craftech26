import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Upload, Box, Sparkles, FileBox, AlertTriangle, RotateCcw, Loader2, Boxes } from "lucide-react";
import Navigation from "@/components/Navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  detectFormat,
  parseSchematic,
  type BlockFormat,
  type VoxelGrid,
} from "@/lib/schematic/parser";

const SchematicViewer3D = lazy(() => import("@/components/schematic-viewer/SchematicViewer3D"));

const MAX_BYTES = 2 * 1024 * 1024;

type ViewState =
  | { kind: "empty" }
  | { kind: "attached"; fileName: string; size: number; buffer: ArrayBuffer; format: BlockFormat }
  | { kind: "rendering"; fileName: string; size: number; buffer: ArrayBuffer; format: BlockFormat }
  | { kind: "ready"; fileName: string; size: number; format: BlockFormat; grid: VoxelGrid }
  | { kind: "error"; message: string };

const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
};

const SchematicViewer = () => {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [state, setState] = useState<ViewState>({ kind: "empty" });
  const inputRef = useRef<HTMLInputElement>(null);

  const presetFileUrl = params.get("file");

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
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error(`Failed to fetch file (${res.status})`);
        const buffer = await res.arrayBuffer();
        if (buffer.byteLength > MAX_BYTES) {
          if (!cancelled) setState({ kind: "error", message: "File too large (max 2MB allowed)" });
          return;
        }
        if (!cancelled) {
          setState({ kind: "attached", fileName, size: buffer.byteLength, buffer, format });
        }
      } catch (err) {
        if (!cancelled) setState({ kind: "error", message: (err as Error).message });
      }
    };
    run();
    return () => { cancelled = true; };
  }, [presetFileUrl]);

  const handleFile = async (file: File) => {
    if (file.size > MAX_BYTES) {
      toast({ title: "File too large", description: "File too large (max 2MB allowed)", variant: "destructive" });
      return;
    }
    const format = detectFormat(file.name);
    if (!format) {
      toast({
        title: "Unsupported file",
        description: "Use a .litematic, .schem, or .schematic file.",
        variant: "destructive",
      });
      return;
    }
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to upload schematic files.",
        variant: "destructive",
      });
      return;
    }
    const buffer = await file.arrayBuffer();

    // Upload to storage + DB metadata (best-effort; don't block rendering on it)
    void persistUpload(user.id, file, format).catch((err) =>
      console.warn("Schematic upload persist failed:", err)
    );

    setState({ kind: "attached", fileName: file.name, size: file.size, buffer, format });
  };

  const handleRender = async () => {
    if (state.kind !== "attached") return;
    setState({ ...state, kind: "rendering" });
    try {
      // Move parsing off the paint thread
      await new Promise((r) => setTimeout(r, 0));
      const grid = await parseSchematic(state.buffer, state.format);
      if (grid.totalBlocks === 0) {
        setState({ kind: "error", message: "Schematic appears to be empty." });
        return;
      }
      setState({
        kind: "ready",
        fileName: state.fileName,
        size: state.size,
        format: state.format,
        grid,
      });
    } catch (err) {
      setState({ kind: "error", message: (err as Error).message || "Failed to parse file." });
    }
  };

  const reset = () => setState({ kind: "empty" });

  const dimensions = useMemo(() => {
    if (state.kind !== "ready") return null;
    const { sizeX, sizeY, sizeZ } = state.grid;
    return `${sizeX} × ${sizeY} × ${sizeZ}`;
  }, [state]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24">
        <header className="mb-6 sm:mb-8 max-w-3xl">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <Sparkles className="h-3 w-3" />
            New
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold font-minecraft text-primary">
            3D Schematic Viewer
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base leading-relaxed">
            Drop a Minecraft schematic and explore it in 3D — rotate, zoom and pan to inspect every
            block. Files stay private to your account; nothing is rendered until you click
            <span className="font-semibold"> Render</span>.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Supported formats: <code>.litematic</code>, <code>.schem</code>, <code>.schematic</code> · Max size 2MB
          </p>
        </header>

        {state.kind === "empty" && (
          <EmptyState onPickFile={() => inputRef.current?.click()} signedIn={!!user} />
        )}

        {state.kind === "error" && (
          <Card className="border-destructive/40">
            <CardContent className="p-6 flex flex-col sm:flex-row items-start gap-4">
              <AlertTriangle className="h-6 w-6 text-destructive flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-semibold mb-1">We couldn't read that file</h3>
                <p className="text-sm text-muted-foreground">{state.message}</p>
              </div>
              <Button variant="outline" onClick={reset} className="gap-1.5">
                <RotateCcw className="h-4 w-4" /> Try again
              </Button>
            </CardContent>
          </Card>
        )}

        {(state.kind === "attached" || state.kind === "rendering") && (
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <FileBox className="h-8 w-8 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{state.fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(state.size)} · {state.format}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={reset} className="gap-1.5" disabled={state.kind === "rendering"}>
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
                <Button onClick={handleRender} disabled={state.kind === "rendering"} className="gap-1.5">
                  {state.kind === "rendering" ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Rendering…</>
                  ) : (
                    <><Box className="h-4 w-4" /> Render / Convert</>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {state.kind === "ready" && (
          <div className="space-y-4">
            <Card>
              <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                <Boxes className="h-7 w-7 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{state.fileName}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                    <span>{formatBytes(state.size)}</span>
                    <span>· {state.format}</span>
                    {dimensions && <span>· {dimensions}</span>}
                    <span>· {state.grid.totalBlocks.toLocaleString()} blocks</span>
                    <span>· {state.grid.palette.length} unique types</span>
                  </div>
                </div>
                <Button variant="outline" onClick={reset} className="gap-1.5">
                  <RotateCcw className="h-4 w-4" /> New file
                </Button>
              </CardContent>
            </Card>

            <div className="rounded-xl overflow-hidden border bg-muted/40 aspect-[16/10] sm:aspect-[16/9] w-full">
              <Suspense fallback={
                <div className="w-full h-full flex items-center justify-center text-muted-foreground gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" /> Loading 3D engine…
                </div>
              }>
                <SchematicViewer3D grid={state.grid} />
              </Suspense>
            </div>

            <p className="text-xs text-muted-foreground text-center sm:text-left">
              Tip: drag to rotate, scroll to zoom, right-click and drag to pan.
            </p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".litematic,.schem,.schematic"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
      </main>
    </div>
  );
};

const EmptyState = ({ onPickFile, signedIn }: { onPickFile: () => void; signedIn: boolean }) => (
  <Card className="border-dashed">
    <CardContent className="p-8 sm:p-12 flex flex-col items-center text-center gap-4">
      <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
        <Upload className="h-7 w-7 text-primary" />
      </div>
      <div>
        <h2 className="text-xl font-bold">Upload a schematic to begin</h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-md">
          {signedIn
            ? "Pick a .litematic, .schem, or .schematic file from your device. We'll show a 3D preview after you press Render."
            : "Sign in to upload your own schematics. Files are private to your account."}
        </p>
      </div>
      <Button onClick={onPickFile} className="gap-1.5" disabled={!signedIn}>
        <Upload className="h-4 w-4" /> Choose file
      </Button>
    </CardContent>
  </Card>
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
    // best-effort cleanup
    await supabase.storage.from("schematic-viewer").remove([path]);
    throw insertErr;
  }
}

export default SchematicViewer;