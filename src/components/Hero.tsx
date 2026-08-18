import { Button } from "@/components/ui/button";
import { Box, LayoutGrid, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-castle.webp";
import { useMemo } from "react";
import HeroSchematic3D from "@/components/HeroSchematic3D";

const Hero = () => {
  // Precompute particle positions so we don't trigger forced reflows
  // by generating new randoms on every render.
  const particles = useMemo(
    () =>
      Array.from({ length: 6 }, () => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        delay: `${Math.random() * 3}s`,
      })),
    [],
  );
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-hero-pattern opacity-95" />
      {/* LCP image — use <img> with fetchpriority so the browser
          prioritizes it instead of treating it as a low-priority bg. */}
      <img
        src={heroImage}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/20" />

      {/* Live 3D schematic backdrop (random public build) */}
      <HeroSchematic3D className="absolute inset-0 w-full h-full opacity-60 mix-blend-screen" />
      
      {/* Floating Particles */}
      <div className="absolute inset-0">
        {particles.map((p, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-accent rounded-sm animate-float opacity-30"
            style={{ left: p.left, top: p.top, animationDelay: p.delay }}
          />
        ))}
      </div>

      <div className="container relative z-10 text-center text-primary-foreground px-4">
        <div className="animate-fade-in-up">
          <div className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full bg-primary-foreground/10 border border-primary-foreground/20 backdrop-blur-sm text-sm font-medium">
            <Sparkles className="h-4 w-4 text-accent" />
            <span>3D preview · Schematics · Zero tutorials</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl 3xl:text-8xl font-bold font-minecraft mb-6 tracking-wider leading-tight">
            BUILD MINECRAFT CREATIONS
            <span className="block text-accent">WITHOUT TUTORIALS</span>
          </h1>
          <p className="text-base sm:text-lg md:text-2xl mb-10 max-w-3xl mx-auto font-medium opacity-90">
            Use schematics, preview builds in 3D, and recreate them instantly in your world.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              asChild
              size="lg"
              className="bg-accent hover:bg-accent/90 text-accent-foreground font-bold px-8 py-4 rounded-block hover-lift"
            >
              <Link to="/builds">
                <LayoutGrid className="mr-2 h-5 w-5" />
                Browse Builds
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-primary-foreground/60 bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary font-bold px-8 py-4 rounded-block hover-lift"
            >
              <Link to="/3d-view">
                <Box className="mr-2 h-5 w-5" />
                Try 3D Viewer
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

export default Hero;