import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";
import Navigation from "@/components/Navigation";
import { supabase } from "@/integrations/supabase/client";
import MaterialList from "@/components/MaterialList";

// 3D rendering is done by the MC Toolkit schematic viewer (public/mc-toolkit), embedded here.
const SchematicViewerPage = () => {
  const [params] = useSearchParams();
  const presetFileUrl = params.get("file");
  const [buildId, setBuildId] = useState<string | undefined>(undefined);
  const [fileName, setFileName] = useState<string>("Schematic");

  useEffect(() => {
    let cancelled = false;
    setBuildId(undefined);
    if (!presetFileUrl) return;
    (async () => {
      const { data } = await supabase
        .from("builds")
        .select("id, title")
        .eq("schematic_file_url", presetFileUrl)
        .maybeSingle();
      if (!cancelled && data?.id) { setBuildId(data.id); if (data.title) setFileName(data.title); }
    })();
    return () => { cancelled = true; };
  }, [presetFileUrl]);

  const src = `/mc-toolkit/index.html?embed=1${presetFileUrl ? `&file=${encodeURIComponent(presetFileUrl)}` : ""}#schematic`;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24 overflow-x-hidden">
        <header className="mb-3 sm:mb-5 max-w-3xl">
          <Badge variant="secondary" className="mb-3 gap-1.5 rounded-full border border-primary/20 bg-primary/10 text-primary text-[10px] uppercase tracking-wider">
            <Sparkles className="h-3 w-3" /> 3D Viewer
          </Badge>
          <h1 className="text-2xl sm:text-4xl font-bold font-minecraft text-primary tracking-wide">
            Minecraft Schematic 3D Viewer
          </h1>
          <p className="text-muted-foreground mt-1.5 text-xs sm:text-sm">
            Open or drop a .schem, .litematic, .nbt, .schematic or .mcstructure file and explore it in 3D.
          </p>
        </header>

        <div className="-mx-4 sm:mx-0 sm:rounded-2xl overflow-hidden border-y sm:border border-border/60 h-[70svh] min-h-[420px] sm:h-[75vh] sm:min-h-[520px] w-auto shadow-2xl">
          <iframe key={src} src={src} title="Schematic 3D viewer" className="w-full h-full border-0" allow="fullscreen" />
        </div>

        {presetFileUrl && (
          <div className="mt-4 max-w-xl">
            <MaterialList schematicUrl={presetFileUrl} buildTitle={fileName} buildId={buildId} hideView3D />
          </div>
        )}
      </main>
    </div>
  );
};

export default SchematicViewerPage;
