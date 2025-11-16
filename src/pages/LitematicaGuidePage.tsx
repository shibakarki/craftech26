import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Book, Download, Play, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const LitematicaGuidePage = () => {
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

  const requirements = [
    { name: "Minecraft Java Edition", met: true },
    { name: "Fabric or Forge Mod Loader", met: true },
    { name: "Litematica Mod", met: false },
    { name: "MaLiLib Library (Required)", met: false },
  ];

  const faqs = [
    {
      question: "What Minecraft versions does Litematica support?",
      answer: "Litematica supports most modern Minecraft versions from 1.12.2 onwards. Make sure to download the correct version for your Minecraft installation.",
    },
    {
      question: "Do I need Fabric or Forge?",
      answer: "Litematica is available for both Fabric and Forge mod loaders. Choose the one that matches your setup. Fabric is generally recommended for better performance.",
    },
    {
      question: "How do I load a schematic file?",
      answer: "Press M to open the Litematica menu, then navigate to 'Load Schematics' and select your .litematic file. You can then place and position it in your world using the placement tools.",
    },
    {
      question: "What is Easy Place mode?",
      answer: "Easy Place is a feature that automatically places blocks when you right-click with the correct item in hand while looking at the schematic overlay. Enable it in the Litematica settings for faster building.",
    },
    {
      question: "Can I use Litematica on servers?",
      answer: "Yes, Litematica works on most servers as it's a client-side mod. However, some servers may have restrictions on certain features like Easy Place mode. Always check your server's rules first.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 pt-24 pb-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="rounded-block font-bold px-4 py-2">
              Tutorial Guide
            </Badge>
          </div>
          <h1 className="text-5xl font-bold font-minecraft text-primary mb-4">
            LITEMATICA GUIDE
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Learn how to use Litematica to easily build any of our schematics in your own world. 
            Perfect for both beginners and experienced builders.
          </p>
        </div>

        {/* Requirements Section */}
        <Card className="mb-12 block-shadow border-0">
          <CardHeader>
            <CardTitle className="text-2xl font-minecraft text-primary">Requirements</CardTitle>
            <CardDescription>What you'll need before getting started</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {requirements.map((req, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                  {req.met ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0" />
                  )}
                  <span className={req.met ? "text-foreground" : "text-muted-foreground font-medium"}>
                    {req.name}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Start Steps */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold font-minecraft text-primary mb-8 text-center">
            Quick Start Guide
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
        </div>

        {/* Detailed Guide Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          <Card className="block-shadow border-0">
            <CardHeader>
              <CardTitle className="text-2xl font-minecraft text-primary">
                What is Litematica?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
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
            </CardContent>
          </Card>

          <Card className="block-shadow border-0">
            <CardHeader>
              <CardTitle className="text-2xl font-minecraft text-primary">
                Installation Guide
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Install Fabric or Forge</h4>
                    <p className="text-sm text-muted-foreground">
                      Download and install either Fabric or Forge mod loader for your Minecraft version.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Download MaLiLib</h4>
                    <p className="text-sm text-muted-foreground">
                      Litematica requires the MaLiLib library. Download it from CurseForge or Modrinth.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Download Litematica</h4>
                    <p className="text-sm text-muted-foreground">
                      Get the latest version of Litematica that matches your Minecraft version.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    4
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Install the Mods</h4>
                    <p className="text-sm text-muted-foreground">
                      Place both mod files in your Minecraft mods folder and launch the game.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Key Features */}
        <Card className="mb-16 block-shadow border-0">
          <CardHeader>
            <CardTitle className="text-2xl font-minecraft text-primary">Key Features</CardTitle>
            <CardDescription>Powerful tools to enhance your building experience</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Holographic Overlay</h4>
                <p className="text-sm text-muted-foreground">
                  See exactly where each block should be placed with a transparent overlay in your world.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Easy Place Mode</h4>
                <p className="text-sm text-muted-foreground">
                  Automatically place blocks by right-clicking with the correct item in hand.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Schematic Browser</h4>
                <p className="text-sm text-muted-foreground">
                  Manage all your schematics with an easy-to-use in-game menu system.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Material Lists</h4>
                <p className="text-sm text-muted-foreground">
                  See exactly what materials you need before starting your build.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Area Selection</h4>
                <p className="text-sm text-muted-foreground">
                  Create your own schematics by selecting areas in your world.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Multi-Region Support</h4>
                <p className="text-sm text-muted-foreground">
                  Work with complex schematics that have multiple disconnected regions.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold font-minecraft text-primary mb-8 text-center">
            Frequently Asked Questions
          </h2>
          <Card className="block-shadow border-0">
            <CardContent className="pt-6">
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-left font-semibold">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>

        {/* Resources Section */}
        <Card className="block-shadow border-0 bg-gradient-to-br from-primary/5 to-accent/5">
          <CardContent className="p-8 text-center">
            <h3 className="text-2xl font-bold font-minecraft text-primary mb-4">
              Ready to Start Building?
            </h3>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Browse our collection of amazing builds and download schematics to use with Litematica.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => window.location.href = '/builds'}>
                <Download className="mr-2 h-5 w-5" />
                Browse Builds
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => window.open('https://www.curseforge.com/minecraft/mc-mods/litematica', '_blank')}
              >
                <ExternalLink className="mr-2 h-5 w-5" />
                Download Litematica
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      
      <Footer />
    </div>
  );
};

export default LitematicaGuidePage;
