import Navigation from "@/components/Navigation";

// Embeds one MC Toolkit tool (public/mc-toolkit) without its own nav bar.
const ToolkitFrame = ({ tool, title, subtitle }: { tool: "materials" | "mobs" | "items"; title: string; subtitle: string }) => (
  <div className="min-h-screen bg-background">
    <Navigation />
    <main className="container mx-auto px-4 pt-20 pb-12 sm:pt-24 overflow-x-hidden">
      <div className="mb-4">
        <h1 className="text-2xl sm:text-4xl font-bold text-foreground">{title}</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">{subtitle}</p>
      </div>
      <div className="-mx-4 sm:mx-0 h-[80svh] min-h-[480px] sm:rounded-2xl overflow-hidden border border-border bg-card">
        <iframe src={`/mc-toolkit/index.html?embed=1#${tool}`} title={title} className="w-full h-full border-0" allow="fullscreen" />
      </div>
    </main>
  </div>
);

export default ToolkitFrame;
