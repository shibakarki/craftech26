import { Seo } from "@/components/Seo";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Upload, Shuffle, Loader2, Info } from "lucide-react";
import Navigation from "@/components/Navigation";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import ViewerMaterials, { type ViewerItem } from "@/components/ViewerMaterials";

// 3D rendering is done by the MC Toolkit schematic viewer (public/mc-toolkit), embedded here.
// The viewer posts build info + materials back; file controls, details and materials live on this page.
const SchematicViewerPage = () => {
  const [params, setParams] = useSearchParams();
  const presetFileUrl = params.get("file");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [info, setInfo] = useState<[string, string][]>([]);
  const [items, setItems] = useState<ViewerItem[]>([]);
  const [blocks, setBlocks] = useState(0);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "mc-toolkit:model") return;
      if (Array.isArray(e.data.info) && e.data.info.length) setInfo(e.data.info);
      setItems(e.data.items || []);
      setBlocks(e.data.blocks || 0);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  useEffect(() => { setInfo([]); setItems([]); setBlocks(0); }, [presetFileUrl]);

  const openLocal = (file: File) => {
    setInfo([]); setItems([]); setBlocks(0);
    frameRef.current?.contentWindow?.postMessage({ type: "mc-toolkit:open", file }, window.location.origin);
  };

  // Random public build that has a 3D schematic file.
  const randomSample = async () => {
    setPicking(true);
    try {
      const { data, error } = await supabase
        .from("builds").select("schematic_file_url")
        .eq("is_public", true).not("schematic_file_url", "is", null).limit(500);
      if (error) throw error;
      const urls = (data || []).map((b) => b.schematic_file_url as string).filter((u) => u && u !== presetFileUrl);
      if (!urls.length) { toast({ title: "No sample available", description: "No builds with 3D schematics yet." }); return; }
      setParams({ file: urls[Math.floor(Math.random() * urls.length)] });
    } catch (e) {
      toast({ title: "Couldn't pick a sample", description: (e as Error).message, variant: "destructive" });
    } finally { setPicking(false); }
  };

  const src = `/mc-toolkit/index.html?embed=1${presetFileUrl ? `&file=${encodeURIComponent(presetFileUrl)}` : ""}#schematic`;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Seo title="3D Minecraft Schematic Viewer — Craft & Build" description="Open .litematic, .schem, .schematic and .nbt files in your browser, view them in 3D layer by layer and get a full material list." path="/3d-view" />
      <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24 overflow-x-hidden">
        <header className="mb-3 sm:mb-5 flex flex-col lg:flex-row lg:items-end gap-3">
          <div className="max-w-3xl">
            <Badge variant="secondary" className="mb-3 gap-1.5 rounded-full border border-primary/20 bg-primary/10 text-primary text-[10px] uppercase tracking-wider">
              <Sparkles className="h-3 w-3" /> 3D Viewer
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-bold font-minecraft text-primary tracking-wide">Minecraft Schematic 3D Viewer</h1>
            <p className="text-muted-foreground mt-1.5 text-xs sm:text-sm">
              .schem · .litematic · .nbt · .schematic · .mcstructure — open a file or drop it on the viewer.
            </p>
          </div>
          <div className="flex gap-2 lg:ml-auto">
            <Button className="rounded-full gap-1.5" onClick={() => inputRef.current?.click()}>
              <Upload className="h-4 w-4" /> Open file
            </Button>
            <Button variant="outline" className="rounded-full gap-1.5" onClick={randomSample} disabled={picking}>
              {picking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shuffle className="h-4 w-4" />} Sample build
            </Button>
            <input ref={inputRef} type="file" hidden accept=".schem,.litematic,.nbt,.schematic,.mcstructure"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) openLocal(f); e.target.value = ""; }} />
          </div>
        </header>

        <div className="-mx-4 sm:mx-0 sm:rounded-2xl overflow-hidden border-y sm:border border-border/60 h-[70svh] min-h-[420px] sm:h-[75vh] sm:min-h-[520px] shadow-2xl">
          <iframe ref={frameRef} key={src} src={src} title="Schematic 3D viewer" className="w-full h-full border-0" allow="fullscreen" />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] items-start">
          <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-lg">
            <div className="flex items-center gap-2 mb-3"><Info className="h-4 w-4 text-primary" /><h2 className="font-semibold">Build details</h2></div>
            {info.length ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                {info.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium tabular-nums truncate">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : <p className="text-sm text-muted-foreground">Open a schematic to see its details.</p>}
          </section>
          <ViewerMaterials items={items} blocks={blocks} />
        </div>
      </main>
    </div>
  );
};

export default SchematicViewerPage;
