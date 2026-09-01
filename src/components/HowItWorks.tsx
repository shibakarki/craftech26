import { Search, Box, Download, Hammer } from "lucide-react";

const steps = [
  { icon: Search, title: "Browse a build", desc: "Explore curated Minecraft creations from the community." },
  { icon: Box, title: "Preview in 3D", desc: "Inspect every block before you commit — right in your browser." },
  { icon: Download, title: "Download the schematic", desc: "Grab the .litematic / .schem file in one click." },
  { icon: Hammer, title: "Build it in your world", desc: "Paste with Litematica or WorldEdit and start building." },
];

const HowItWorks = () => {
  return (
    <section className="relative py-24">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-4">How it works</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From discovery to in-game build in four simple steps.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {steps.map((s, i) => (
            <div
              key={s.title}
              className="relative glass glass-sheen glass-hover rounded-[1.5rem] p-6"
            >
              <div className="text-xs font-medium text-muted-foreground mb-4">0{i + 1}</div>
              <div className="w-11 h-11 rounded-2xl glass-subtle flex items-center justify-center mb-4">
                <s.icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold text-lg mb-2 tracking-tight">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
