import { Button } from "@/components/ui/button";
import { Box, LayoutGrid, Upload } from "lucide-react";
import { Link } from "react-router-dom";

const SecondaryCTA = () => {
  return (
    <section className="relative py-24 overflow-hidden">
      <div
        className="ambient-glow w-[36rem] h-[36rem] left-1/2 -translate-x-1/2 top-0 opacity-30"
        style={{ background: "hsl(var(--glow-a) / 0.5)" }}
      />
      <div className="container relative mx-auto px-4">
        <div className="glass-strong glass-sheen relative rounded-[2rem] px-6 py-14 md:px-16 text-center overflow-hidden">
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-4">Start building now</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-9">
            Browse the build library, drop a schematic into the 3D viewer, or share your own creation with the community.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Button asChild size="lg" className="rounded-full px-7 font-medium">
              <Link to="/builds"><LayoutGrid className="mr-2 h-5 w-5" /> Explore Builds</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-7 font-medium glass-subtle border-0">
              <Link to="/3d-view"><Box className="mr-2 h-5 w-5" /> Open 3D Viewer</Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="rounded-full px-7 font-medium">
              <Link to="/3d-view"><Upload className="mr-2 h-5 w-5" /> Upload Schematic</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SecondaryCTA;
