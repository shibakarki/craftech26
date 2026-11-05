import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { attachTool } from "@/lib/toolkit/runtime";
import { cn } from "@/lib/utils";

type SchemView = {
  openFile: (f: File) => Promise<void>;
  openUrl: (u: string) => Promise<void>;
  captureThumbnail: (w?: number, h?: number) => Promise<Blob | null>;
};
const view = () => (window as unknown as { SchemView?: SchemView }).SchemView;

export type ToolkitStageHandle = { capture: () => Promise<Blob | null> };

type Props = { file?: File | null; url?: string | null; onLoaded?: () => void; className?: string };

// Compact MC Toolkit 3D viewer for admin forms; capture() returns a transparent 16:9 PNG of the current angle.
const ToolkitStage = forwardRef<ToolkitStageHandle, Props>(({ file, url, onLoaded, className }, ref) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const loadedRef = useRef(onLoaded);
  loadedRef.current = onLoaded;

  useImperativeHandle(ref, () => ({ capture: async () => (await view()?.captureThumbnail()) ?? null }));

  useEffect(() => {
    let detach: (() => void) | undefined;
    let alive = true;
    attachTool("schem", hostRef.current!).then((d) => {
      if (!alive) { d(); return; }
      detach = d;
      setReady(true);
    });
    const onModel = () => loadedRef.current?.();
    window.addEventListener("mct:model", onModel);
    return () => { alive = false; detach?.(); window.removeEventListener("mct:model", onModel); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (file) view()?.openFile(file);
    else if (url) view()?.openUrl(url);
  }, [ready, file, url]);

  return (
    <div className={cn("relative rounded-lg overflow-hidden border border-border bg-card", className)}>
      <div ref={hostRef} className="mct h-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading viewer…
        </div>
      )}
    </div>
  );
});
ToolkitStage.displayName = "ToolkitStage";

export default ToolkitStage;
