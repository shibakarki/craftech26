import { Button } from "@/components/ui/button";
import { Box, LayoutGrid, Sparkles, Layers, Users } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-castle.webp";
import HeroSchematic3D from "@/components/HeroSchematic3D";

const Hero = () => {
  return (
    <section className="relative min-h-[100svh] flex items-center overflow-hidden pt-28 pb-16">
      {/* Ambient aurora */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="ambient-glow w-[38rem] h-[38rem] -top-40 -left-32 opacity-40"
          style={{ background: "hsl(var(--glow-a) / 0.55)" }}
        />
        <div
          className="ambient-glow w-[34rem] h-[34rem] top-1/3 -right-24 opacity-35"
          style={{ background: "hsl(var(--glow-b) / 0.45)" }}
        />
      </div>

      <div className="container relative z-10 px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5">
          {/* Headline tile */}
          <div className="lg:col-span-7 relative glass glass-sheen glass-hover rounded-[1.75rem] p-8 md:p-12 overflow-hidden">
            <div className="inline-flex items-center gap-2 mb-6 px-3.5 py-1.5 rounded-full glass-subtle text-xs md:text-sm font-medium">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>3D preview · Schematics · Zero tutorials</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05] mb-5">
              Build Minecraft creations
              <span className="block text-accent">without tutorials</span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-xl mb-8 leading-relaxed">
              Use schematics, preview builds in 3D, and recreate them instantly in your world.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="rounded-full px-7 font-medium">
                <Link to="/builds">
                  <LayoutGrid className="mr-2 h-5 w-5" /> Browse Builds
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full px-7 font-medium glass-subtle border-0"
              >
                <Link to="/3d-view">
                  <Box className="mr-2 h-5 w-5" /> Try 3D Viewer
                </Link>
              </Button>
            </div>
          </div>

          {/* Live viewer tile */}
          <div className="lg:col-span-5 grid grid-rows-[1fr_auto] gap-4 md:gap-5">
            <div className="relative glass glass-sheen rounded-[1.75rem] overflow-hidden min-h-[16rem] lg:min-h-[22rem]">
              <img
                src={heroImage}
                alt=""
                aria-hidden="true"
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-25"
              />
              <HeroSchematic3D className="absolute inset-0 w-full h-full" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-2xl glass-subtle px-3.5 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <Layers className="h-3.5 w-3.5 text-accent" /> Live schematic preview
                </span>
                <Link to="/3d-view" className="text-accent font-medium">
                  Open →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 md:gap-5">
              <div className="glass glass-sheen rounded-[1.5rem] p-5">
                <Users className="h-5 w-5 text-accent mb-3" />
                <div className="text-2xl font-semibold">Community</div>
                <p className="text-xs text-muted-foreground mt-1">Builds shared by creators</p>
              </div>
              <div className="glass glass-sheen rounded-[1.5rem] p-5">
                <Box className="h-5 w-5 text-accent mb-3" />
                <div className="text-2xl font-semibold">In-browser</div>
                <p className="text-xs text-muted-foreground mt-1">No install, no downloads</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
