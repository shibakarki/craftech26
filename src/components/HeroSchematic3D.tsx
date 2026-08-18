import { lazy, Suspense, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { detectFormat, parseSchematic, type VoxelGrid } from "@/lib/schematic/parser";

const SchematicViewer3D = lazy(() => import("@/components/schematic-viewer/SchematicViewer3D"));

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * Picks a random public build that has a schematic and renders it slowly
 * rotating behind the hero copy. Loads lazily and after first paint so it
 * never competes with the hero's LCP text.
 */
const HeroSchematic3D = ({ className = "" }: { className?: string }) => {
  const [grid, setGrid] = useState<VoxelGrid | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;

    const load = async () => {
      try {
        const { data } = await supabase
          .from("builds")
          .select("schematic_file_url")
          .eq("is_public", true)
          .not("schematic_file_url", "is", null)
          .limit(30);
        const urls = (data ?? [])
          .map((r) => r.schematic_file_url)
          .filter((u): u is string => !!u);
        if (!urls.length || cancelled) return;

        const url = urls[Math.floor(Math.random() * urls.length)];
        const fileName = decodeURIComponent(url.split("/").pop() || "");
        const format = detectFormat(fileName);
        if (!format) return;

        const res = await fetch(url);
        if (!res.ok) return;
        const buffer = await res.arrayBuffer();
        if (cancelled || buffer.byteLength > MAX_BYTES) return;

        const parsed = await parseSchematic(buffer, format);
        if (!cancelled && parsed.totalBlocks > 0) setGrid(parsed);
      } catch {
        /* hero decoration only — silently keep the static backdrop */
      }
    };

    const idle = window.setTimeout(load, 1200);
    return () => { cancelled = true; window.clearTimeout(idle); };
  }, []);

  if (!grid) return null;

  return (
    <div className={`pointer-events-none ${className}`} aria-hidden="true">
      <Suspense fallback={null}>
        <SchematicViewer3D
          grid={grid}
          settings={{ ambient: 0.85, sun: 1, wireframe: false, shadows: false, grid: false, textures: true }}
          autoRotate
          interactive={false}
          hideBadge
          background={null}
        />
      </Suspense>
    </div>
  );
};

export default HeroSchematic3D;