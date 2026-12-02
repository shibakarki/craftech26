import { Seo } from "@/components/Seo";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Upload, Shuffle, Loader2, Info } from "lucide-react";
import ToolkitFrame from "@/components/ToolkitFrame";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import ViewerMaterials, { type ViewerItem } from "@/components/ViewerMaterials";

// 3D rendering is the MC Toolkit schematic viewer running in this page (see src/lib/toolkit/runtime.ts).
// It reports build info + materials via the `mct:model` event; file controls, details and materials live on this page.
const SchematicViewerPage = () => {
  const [params, setParams] = useSearchParams();
  const presetFileUrl = params.get("file");
  const uploadId = params.get("upload");
  const inputRef = useRef<HTMLInputElement>(null);
  const [info, setInfo] = useState<[string, string][]>([]);
  const [items, setItems] = useState<ViewerItem[]>([]);
  const [blocks, setBlocks] = useState(0);
  const [picking, setPicking] = useState(false);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onModel = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      if (Array.isArray(d.info) && d.info.length) setInfo(d.info);
      setItems(d.items || []);
      setBlocks(d.blocks || 0);
    };
    window.addEventListener("mct:model", onModel);
    return () => window.removeEventListener("mct:model", onModel);
  }, []);

  useEffect(() => {
    setInfo([]); setItems([]); setBlocks(0);
    if (!ready) return;
    let cancelled = false;
    if (uploadId) {
      void (async () => {
        const { data: row, error } = await supabase.from("schematic_viewer_files")
          .select("file_name,storage_path").eq("id", uploadId).maybeSingle();
        if (cancelled) return;
        if (error || !row) {
          toast({ title: "File unavailable", description: "Sign in with an account that has access.", variant: "destructive" });
          return;
        }
        const { data: file, error: fileError } = await supabase.storage.from("schematic-viewer").download(row.storage_path);
        if (cancelled) return;
        if (fileError || !file) {
          toast({ title: "File unavailable", description: "You no longer have access to this file.", variant: "destructive" });
          return;
        }
        await window.SchemView?.openFile(new File([file], row.file_name));
      })();
    } else if (presetFileUrl) window.SchemView?.openUrl(presetFileUrl);
    return () => { cancelled = true; };
  }, [presetFileUrl, uploadId, ready]);

  const openLocal = (file: File) => {
    setInfo([]); setItems([]); setBlocks(0);
    window.SchemView?.openFile(file);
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

  return (
    <>
      <Seo title="3D Minecraft Schematic Viewer — Craft & Build" description="Open .litematic, .schem, .schematic and .nbt files in your browser, view them in 3D layer by layer and get a full material list." path="/3d-view" />
      <ToolkitFrame
        tool="schem"
        stage
        onReady={() => setReady(true)}
        title="Schematic 3D Viewer"
        subtitle=".schem · .litematic · .nbt · .schematic · .mcstructure — open a file or drop it on the viewer."
        actions={<>
          <Button className="rounded-full gap-1.5" onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Open file
          </Button>
          <Button variant="outline" className="rounded-full gap-1.5" onClick={randomSample} disabled={picking}>
            {picking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shuffle className="h-4 w-4" />} Sample build
          </Button>
          <input ref={inputRef} type="file" hidden accept=".schem,.litematic,.nbt,.schematic,.mcstructure"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) openLocal(f); e.target.value = ""; }} />
        </>}
      >
        <div className="mt-4 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] items-start">
          <section className="order-2 lg:order-1 rounded-2xl border border-border bg-card p-4 shadow-lg">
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
          <div className="order-1 lg:order-2 min-w-0"><ViewerMaterials items={items} blocks={blocks} /></div>
        </div>
      </ToolkitFrame>
    </>
  );
};

export default SchematicViewerPage;
