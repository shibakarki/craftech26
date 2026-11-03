import { forwardRef, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { useToolkitTheme } from "@/hooks/useToolkitTheme";

type Props = {
  tool: "materials" | "mobs" | "items" | "schematic";
  title: string;
  subtitle: string;
  src?: string;
  actions?: ReactNode;
  hint?: string;
  children?: ReactNode;
};

// Embeds one MC Toolkit tool (public/mc-toolkit) with the shared page header, site theme and fullscreen.
const ToolkitFrame = forwardRef<HTMLIFrameElement | null, Props>(({ tool, title, subtitle, src, actions, hint, children }, ref) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => frameRef.current as HTMLIFrameElement);
  useToolkitTheme(frameRef);
  const hintKey = `toolkit-hint-${tool}`;
  const [showHint, setShowHint] = useState(() => !!hint && !localStorage.getItem(hintKey));
  const url = src ?? `/mc-toolkit/index.html?embed=1#${tool}`;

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
            <Button variant="outline" className="rounded-full gap-1.5" onClick={() => boxRef.current?.requestFullscreen?.()}>
              <Maximize2 className="h-4 w-4" /> <span className="hidden sm:inline">Fullscreen</span>
            </Button>
          </div>
        </header>
        <div ref={boxRef} className="relative -mx-4 sm:mx-0 h-[calc(100svh-11rem)] min-h-[420px] sm:h-[calc(100svh-12rem)] sm:min-h-[520px] sm:rounded-2xl overflow-hidden border-y sm:border border-border bg-card shadow-lg">
          <iframe ref={frameRef} key={url} src={url} title={title} className="w-full h-full border-0" allow="fullscreen" />
          {showHint && (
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
});
ToolkitFrame.displayName = "ToolkitFrame";

export default ToolkitFrame;
