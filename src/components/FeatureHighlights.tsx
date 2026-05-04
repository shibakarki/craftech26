import { Box, Zap, FileBox, Workflow } from "lucide-react";

const features = [
  { icon: Box, title: "3D preview before building", desc: "Rotate, zoom, and inspect every block before you commit time." },
  { icon: Zap, title: "No long tutorials", desc: "Skip 30-minute videos — go straight to schematic-based building." },
  { icon: FileBox, title: "Direct schematic usage", desc: "Litematica, .schem, and .schematic files supported out of the box." },
  { icon: Workflow, title: "Fast, practical workflow", desc: "Browse → preview → download → paste. That's it." },
];

const FeatureHighlights = () => {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-minecraft text-primary mb-4">
            WHY CRAFT &amp; BUILD
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A tool-driven platform built for builders who want results, not tutorials.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {features.map((f) => (
            <div
              key={f.title}
              className="flex gap-4 p-6 rounded-2xl border border-border/60 bg-card hover:border-primary/40 transition-all duration-300"
            >
              <div className="shrink-0 w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center">
                <f.icon className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeatureHighlights;
