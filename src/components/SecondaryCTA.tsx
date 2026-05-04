import { Button } from "@/components/ui/button";
import { Box, LayoutGrid, Upload } from "lucide-react";
import { Link } from "react-router-dom";

const SecondaryCTA = () => {
  return (
    <section className="py-20 bg-gradient-to-br from-primary to-primary-hover text-primary-foreground">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold font-minecraft mb-4">
          START BUILDING NOW
        </h2>
        <p className="text-lg opacity-90 max-w-2xl mx-auto mb-8">
          Browse the build library, drop a schematic into the 3D viewer, or share your own creation with the community.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Button asChild size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground font-bold rounded-block hover-lift">
            <Link to="/builds"><LayoutGrid className="mr-2 h-5 w-5" /> Explore Builds</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-primary-foreground/60 bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary font-bold rounded-block hover-lift">
            <Link to="/3d-view"><Box className="mr-2 h-5 w-5" /> Open 3D Viewer</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-primary-foreground/60 bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary font-bold rounded-block hover-lift">
            <Link to="/3d-view"><Upload className="mr-2 h-5 w-5" /> Upload Schematic</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default SecondaryCTA;
