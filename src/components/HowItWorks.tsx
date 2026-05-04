import { Search, Box, Download, Hammer } from "lucide-react";

const steps = [
  { icon: Search, title: "Browse a build", desc: "Explore curated Minecraft creations from the community." },
  { icon: Box, title: "Preview in 3D", desc: "Inspect every block before you commit — right in your browser." },
  { icon: Download, title: "Download the schematic", desc: "Grab the .litematic / .schem file in one click." },
  { icon: Hammer, title: "Build it in your world", desc: "Paste with Litematica or WorldEdit and start building." },
];

const HowItWorks = () => {
  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-minecraft text-primary mb-4">HOW IT WORKS</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From discovery to in-game build in four simple steps.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((s, i) => (
            <div
              key={s.title}
              className="relative bg-card border border-border/60 rounded-2xl p-6 hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 shadow-sm hover:shadow-md"
            >
              <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center shadow">
                {i + 1}
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <s.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
