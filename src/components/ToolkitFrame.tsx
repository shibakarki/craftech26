import { StageSkeleton } from "@/components/Skeletons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, Maximize2, X } from "lucide-react";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { attachTool, type ToolkitTool } from "@/lib/toolkit/runtime";
import { cn } from "@/lib/utils";

type Props = {
  tool: ToolkitTool;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  hint?: string;
  children?: ReactNode;
  /** Fixed-height stage (3D viewer); other tools flow with the page. */
  stage?: boolean;
  onReady?: () => void;
};

// Shows one MC Toolkit tool inside the site page, with the shared page header and fullscreen.
const ToolkitFrame = ({ tool, title, subtitle, actions, hint, children, stage, onReady }: Props) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hintKey = `toolkit-hint-${tool}`;
  const [showHint, setShowHint] = useState(() => !!hint && !localStorage.getItem(hintKey));
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    let detach: (() => void) | undefined;
    let alive = true;
    const host = hostRef.current;
    if (!host) return;
    setLoading(true);
    setError(null);
    attachTool(tool, host)
      .then((d) => { if (!alive) { d(); return; } detach = d; setLoading(false); readyRef.current?.(); })
      .catch((e) => alive && setError((e as Error).message));
    return () => { alive = false; detach?.(); };
  }, [tool]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24 overflow-x-hidden">
        <header className="mb-3 sm:mb-4 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-4xl font-bold text-foreground">{title}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">{subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {actions}
            {stage && (
              <Button variant="outline" className="rounded-full gap-1.5" onClick={() => boxRef.current?.requestFullscreen?.()}>
                <Maximize2 className="h-4 w-4" /> <span className="hidden sm:inline">Fullscreen</span>
              </Button>
            )}
          </div>
        </header>
        <div
          ref={boxRef}
          className={cn(
            "relative",
            stage
              ? "-mx-4 sm:mx-0 h-[calc(100svh-11rem)] min-h-[420px] sm:h-[calc(100svh-12rem)] sm:min-h-[520px] sm:rounded-2xl overflow-hidden border-y sm:border border-border bg-card shadow-lg"
              : "min-h-[420px]",
          )}
        >
          <div ref={hostRef} className={cn("mct", stage && "h-full")} />
          {(loading || error) && (
            error ? (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">{error}</div>
            ) : <StageSkeleton />
          )}
          {showHint && !loading && (
            <button
              type="button"
              onClick={() => { localStorage.setItem(hintKey, "1"); setShowHint(false); }}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-background/90 border border-border px-3 py-1.5 text-xs text-foreground shadow-md backdrop-blur"
            >
              {hint} <X className="h-3 w-3" />
            </button>
          )}
        </div>
        {children}
      </main>
    </div>
  );
};

export default ToolkitFrame;
