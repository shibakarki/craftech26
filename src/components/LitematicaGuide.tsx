import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Book, Download, Play, ExternalLink } from "lucide-react";

const LitematicaGuide = () => {
  const steps = [
    {
      step: 1,
      title: "Install Litematica",
      description: "Download and install the Litematica mod for your Minecraft version",
      icon: Download,
    },
    {
      step: 2,
      title: "Download Schematics",
      description: "Get the .litematic files from our build collection",
      icon: Download,
    },
    {
      step: 3,
      title: "Load in Game",
      description: "Use Litematica hotkeys to load and position your schematic",
      icon: Play,
    },
    {
      step: 4,
      title: "Start Building",
      description: "Follow the holographic overlay to build block by block",
      icon: Book,
    },
  ];

  return (
    <section id="guide" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="rounded-block font-bold px-4 py-2">
              Tutorial Guide
            </Badge>
          </div>
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            LITEMATICA GUIDE
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Learn how to use Litematica to easily build any of our schematics in your own world. 
            Perfect for both beginners and experienced builders.
          </p>
        </div>

        {/* Quick Start Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {steps.map((step) => (
            <Card 
              key={step.step} 
              className="text-center hover-lift block-shadow border-0 bg-card-pattern"
            >
              <CardHeader>
                <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
                  <step.icon className="h-8 w-8 text-primary mx-auto" />
                </div>
                <div className="bg-accent text-accent-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mx-auto mb-2">
                  {step.step}
                </div>
                <CardTitle className="text-lg font-minecraft">{step.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {step.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Detailed Guide Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h3 className="text-2xl font-bold text-primary mb-6 font-minecraft">
              What is Litematica?
            </h3>
            <div className="space-y-4 text-muted-foreground">
              <p>
                Litematica is a powerful Minecraft mod that allows you to create, save, and load 
                schematic files. It provides a holographic overlay in your world that shows you 
                exactly where to place each block.
              </p>
              <p>
                With Litematica, you can build complex structures with precision and speed. 
                It's especially useful for recreating builds from tutorials or sharing your 
                own creations with the community.
              </p>
              <div className="bg-accent/10 rounded-block p-4 border-l-4 border-accent">
                <p className="text-accent-foreground font-medium">
                  💡 Pro Tip: Use the Easy Place mode to automatically place blocks 
                  when you right-click with the correct item in hand!
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-lg p-6 block-shadow">
            <h4 className="text-xl font-bold text-primary mb-4 font-minecraft">
              Quick Setup
            </h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <p className="font-medium">Install Fabric or Forge</p>
                  <p className="text-sm text-muted-foreground">Required mod loader for your Minecraft version</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <p className="font-medium">Download MaLiLib + Litematica</p>
                  <p className="text-sm text-muted-foreground">MaLiLib is required as a dependency</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                  3
                </div>
                <div>
                  <p className="font-medium">Configure Hotkeys</p>
                  <p className="text-sm text-muted-foreground">Set up convenient keys for tool menu and operations</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="text-center mt-12">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold px-8"
            >
              <Book className="mr-2 h-5 w-5" />
              Full Tutorial
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="border-primary text-primary hover:bg-primary hover:text-primary-foreground rounded-block font-bold px-8"
            >
              <ExternalLink className="mr-2 h-5 w-5" />
              Download Litematica
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LitematicaGuide;