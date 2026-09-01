import { Box, Zap, FileBox, Workflow } from "lucide-react";

const features = [
  { icon: Box, title: "3D preview before building", desc: "Rotate, zoom, and inspect every block before you commit time." },
  { icon: Zap, title: "No long tutorials", desc: "Skip 30-minute videos — go straight to schematic-based building." },
  { icon: FileBox, title: "Direct schematic usage", desc: "Litematica, .schem, and .schematic files supported out of the box." },
  { icon: Workflow, title: "Fast, practical workflow", desc: "Browse → preview → download → paste. That's it." },
];

const FeatureHighlights = () => {
  return (
    <section className="relative py-24 overflow-hidden">
      <div
        className="ambient-glow w-[30rem] h-[30rem] left-1/2 -translate-x-1/2 top-10 opacity-25"
        style={{ background: "hsl(var(--glow-b) / 0.4)" }}
      />
      <div className="container relative mx-auto px-4">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-4">Why Craft &amp; Build</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A tool-driven platform built for builders who want results, not tutorials.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5 max-w-4xl mx-auto">
          {features.map((f) => (
            <div
              key={f.title}
              className="flex gap-4 p-6 rounded-[1.5rem] glass glass-sheen glass-hover"
            >
              <div className="shrink-0 w-11 h-11 rounded-2xl glass-subtle flex items-center justify-center">
                <f.icon className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1 tracking-tight">{f.title}</h3>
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
