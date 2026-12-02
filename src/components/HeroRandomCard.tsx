import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Box, Layers, Dices } from "lucide-react";
import AssetThumbnail from "@/components/assets/AssetThumbnail";

interface RandomPick {
  href: string;
  title: string;
  image: string | null;
  kind: "Build" | "Asset";
  meta?: string;
}

/**
 * Picks a random public build OR asset (fresh on every page load) and shows
 * it as a full-bleed card inside the hero tile, replacing the live 3D viewer.
 */
const HeroRandomCard = ({ className = "" }: { className?: string }) => {
  const [pick, setPick] = useState<RandomPick | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [buildsRes, assetsRes] = await Promise.all([
          supabase
            .from("builds")
            .select("id, title, thumbnail_url")
            .eq("is_public", true)
            .limit(25),
          supabase
            .from("assets")
            .select("id, name, thumbnail_url, category")
            .eq("is_public", true)
            .limit(25),
        ]);

        if (cancelled) return;

        const candidates: RandomPick[] = [];

        for (const b of buildsRes.data ?? []) {
          candidates.push({
            href: `/build/${b.id}`,
            title: b.title,
            image: b.thumbnail_url ?? null,
            kind: "Build",
          });
        }
        for (const a of assetsRes.data ?? []) {
          candidates.push({
            href: `/assets/${a.id}`,
            title: a.name,
            image: a.thumbnail_url ?? null,
            kind: "Asset",
            meta: a.category,
          });
        }

        if (!candidates.length || cancelled) return;
        setPick(candidates[Math.floor(Math.random() * candidates.length)]);
      } catch {
        /* hero decoration only — the fallback backdrop stays visible */
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={`${className} group`}>
      {pick ? (
        <Link
          to={pick.href}
          className="block w-full h-full relative overflow-hidden"
          aria-label={`Open random ${pick.kind.toLowerCase()}: ${pick.title}`}
        >
          {pick.kind === "Asset" ? (
            <AssetThumbnail src={pick.image} alt={pick.title} eager imageClassName="motion-safe:transition-transform duration-700 motion-safe:group-hover:scale-105" />
          ) : pick.image ? (
            <img
              src={pick.image}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-muted/40">
              <Box className="h-10 w-10 text-muted-foreground" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-background/10 to-transparent" />

          <Badge variant="secondary" className="absolute top-3 right-3">
            {pick.kind}
          </Badge>

          <div className="absolute bottom-3 left-3 right-3 rounded-2xl glass-subtle px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-0.5">
              <Dices className="h-3.5 w-3.5 text-accent" />
              <span>Random pick · new every visit</span>
            </div>
            <div className="font-medium leading-tight line-clamp-1">{pick.title}</div>
            {pick.meta && (
              <div className="text-xs text-muted-foreground capitalize mt-0.5">{pick.meta}</div>
            )}
          </div>
        </Link>
      ) : loading ? (
        <div role="status" aria-label="Loading random pick" className="relative w-full h-full">
          <Skeleton className="absolute inset-0 rounded-2xl" />
          <div className="absolute bottom-4 left-4 right-4 space-y-2">
            <Skeleton className="h-4 w-1/3 bg-background/60" />
            <Skeleton className="h-6 w-3/4 bg-background/60" />
          </div>
        </div>
      ) : (
        <div className="h-full w-full flex items-center justify-center bg-muted/40"><Box className="h-10 w-10 text-muted-foreground" /></div>
      )}
    </div>
  );
};

export default HeroRandomCard;
