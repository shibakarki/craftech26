import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Book, Download, Package, Palette, Sparkles } from "lucide-react";

const LitematicaGuide = () => {
  const highlights = [
    {
      title: "Popular Mods",
      description: "Litematica, WorldEdit, Axiom, and more essential building mods",
      icon: Package,
    },
    {
      title: "Best Shaders",
      description: "Stunning shaders for showcasing and cinematic shots",
      icon: Palette,
    },
    {
      title: "Complete Guides",
      description: "Step-by-step tutorials for installation and usage",
      icon: Book,
    },
    {
      title: "Editor's Picks",
      description: "Hand-picked recommendations for builders and creators",
      icon: Sparkles,
    },
  ];

  return (
    <section id="guide" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="rounded-block font-bold px-4 py-2">
              <Sparkles className="w-4 h-4 mr-1" />
              Resources Hub
            </Badge>
          </div>
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            MINECRAFT TOOLS & MODS
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover the best mods, shaders, and tools to enhance your building experience. 
            Everything you need in one place.
          </p>
        </div>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {highlights.map((item, index) => (
            <Card 
              key={index} 
              className="text-center hover-lift block-shadow border-0 bg-card-pattern"
            >
              <CardHeader>
                <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
                  <item.icon className="h-8 w-8 text-primary mx-auto" />
                </div>
                <CardTitle className="text-lg font-minecraft">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {item.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action Button */}
        <div className="text-center mt-12">
          <Button 
            size="lg" 
            className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold px-8"
            onClick={() => window.location.href = '/litematica-guide'}
          >
            <Package className="mr-2 h-5 w-5" />
            Browse Mods & Shaders
          </Button>
        </div>
      </div>
    </section>
  );
};

export default LitematicaGuide;