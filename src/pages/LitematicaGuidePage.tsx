import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Book, Download, Play, ExternalLink, CheckCircle2, AlertCircle, Keyboard, Settings, Wrench, Video, FileText, Lightbulb, Zap, MousePointer } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AdBanner } from '@/components/ads';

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

  const keybinds = [
    { key: "M", action: "Open Main Menu", description: "Access all Litematica features" },
    { key: "M + C", action: "Configuration Menu", description: "Change mod settings and preferences" },
    { key: "M + S", action: "Schematic Manager", description: "Load, save, and manage schematics" },
    { key: "M + A", action: "Area Selection", description: "Create new schematics from your builds" },
    { key: "M + P", action: "Schematic Placements", description: "Manage placed schematics" },
    { key: "Middle Click", action: "Pick Block", description: "Pick the schematic block you're looking at" },
    { key: "Scroll Wheel", action: "Layer Mode", description: "Move through schematic layers when enabled" },
    { key: "G", action: "Toggle Overlay", description: "Show/hide the schematic overlay" },
  ];

  const troubleshooting = [
    {
      problem: "Litematica won't load/game crashes",
      solution: "Make sure you have MaLiLib installed. Both Litematica AND MaLiLib must match your Minecraft version and mod loader (Fabric/Forge). Check crash logs for version mismatches."
    },
    {
      problem: "Can't see the schematic overlay",
      solution: "Press 'M' then 'R' to open the render settings. Make sure 'Schematic Rendering' is enabled. Also check if you accidentally toggled it off with 'G' key."
    },
    {
      problem: "Easy Place mode not working",
      solution: "Some servers disable Easy Place. Also ensure you have the exact correct block in hand - variants matter (e.g., oak planks vs birch planks). Enable 'Easy Place Mode' in settings first."
    },
    {
      problem: "Schematic is in the wrong position",
      solution: "Use M + P to open placements, select your schematic, and use the move tool. You can nudge it with arrow keys or enter exact coordinates for precise placement."
    },
    {
      problem: "Missing blocks in the overlay",
      solution: "This might be a resource pack issue. Try without resource packs first. Also check if you have 'Ignore Entities' enabled when you don't want to see entities."
    },
    {
      problem: "Can't load downloaded .litematic file",
      solution: "Place the .litematic file in: .minecraft/schematics/. Then open Litematica menu (M), go to Load Schematics, and click the folder icon to refresh the list."
    }
  ];

  const advancedTips = [
    {
      title: "Material List Planning",
      description: "Before building, press M > placements > material list to see exactly how many of each block you need. You can even export this list!",
      icon: FileText
    },
    {
      title: "Layer-by-Layer Building",
      description: "Enable render layers (M > render settings > Layer Mode). Use scroll wheel to move through layers. Perfect for building tall structures systematically.",
      icon: Lightbulb
    },
    {
      title: "Schematic Verifier",
      description: "Enable Schematic Verifier overlay to highlight misplaced or missing blocks in red/orange. Helps catch mistakes while building.",
      icon: CheckCircle2
    },
    {
      title: "Clone Areas",
      description: "Use Area Selection (M > A) to copy parts of your world. Great for duplicating patterns or creating templates from existing builds.",
      icon: Zap
    },
    {
      title: "Paste Mode Options",
      description: "In placement settings, try different paste modes: All blocks, Missing only, or Replace mode. Missing only is great for updating builds.",
      icon: Settings
    },
    {
      title: "Rotation and Mirroring",
      description: "Right-click the schematic in placement menu to rotate or mirror it. Create variations of the same build instantly!",
      icon: MousePointer
    }
  ];

  const faqs = [
    {
      question: "What Minecraft versions does Litematica support?",
      answer: "Litematica supports most modern Minecraft versions from 1.12.2 onwards, including the latest versions. Always download the version that exactly matches your Minecraft installation and mod loader (Fabric/Forge).",
    },
    {
      question: "Do I need Fabric or Forge?",
      answer: "Litematica is available for both Fabric and Forge mod loaders. Choose the one that matches your setup. Fabric is generally recommended for better performance and faster updates.",
    },
    {
      question: "How do I load a schematic file?",
      answer: "First, place your .litematic file in the '.minecraft/schematics/' folder. Press M > Load Schematics > select your file > Load. Then position it in your world and start building!",
    },
    {
      question: "What is Easy Place mode?",
      answer: "Easy Place is a feature that automatically places blocks when you right-click with the correct item in hand while looking at the schematic overlay. Enable it in Litematica settings (M > C > Generic > easyPlaceMode). Note: Some servers disable this feature.",
    },
    {
      question: "Can I use Litematica on servers?",
      answer: "Yes! Litematica is a client-side mod and works on most servers without requiring server-side installation. However, some servers restrict features like Easy Place mode. Always check your server's rules. The schematic overlay is visible only to you.",
    },
    {
      question: "Where do I find the mods folder?",
      answer: "Press Windows+R, type '%appdata%' and press Enter. Navigate to '.minecraft/mods/'. If the mods folder doesn't exist, create it. On Mac: ~/Library/Application Support/minecraft/mods/",
    },
    {
      question: "Do I need OptiFine with Litematica?",
      answer: "No, OptiFine is not required. However, if you use OptiFine, there might be rare rendering conflicts. For Fabric, consider using Sodium + Iris for better performance instead of OptiFine.",
    },
    {
      question: "Can I create my own schematics?",
      answer: "Absolutely! Press M > A to enter Area Selection mode. Select the area you want to save, give it a name, and save it as a .litematic file. You can share this file with others!",
    },
    {
      question: "Why are some blocks not showing in the overlay?",
      answer: "This can happen with modded blocks or if you're using an incompatible resource pack. Make sure your schematic was created in the same or compatible Minecraft version. Try disabling resource packs temporarily.",
    },
    {
      question: "How do I rotate a schematic?",
      answer: "After loading a schematic, press M > P (Placements). Click on your schematic, then click 'Configuration'. You'll see rotation buttons. You can rotate in 90-degree increments or mirror along any axis.",
    }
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

        {/* Top Banner Ad */}
        <div className="mb-12 rounded-lg overflow-hidden bg-muted/30 p-2">
          <AdBanner adSlot="YOUR_BANNER_SLOT" className="rounded-lg" />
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
                Detailed Installation Guide
              </CardTitle>
              <CardDescription>Follow these exact steps for a successful installation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Install Fabric or Forge Mod Loader</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      <strong>For Fabric (Recommended):</strong> Go to <a href="https://fabricmc.net/use/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">fabricmc.net</a>, download the installer, run it, select your Minecraft version, and click Install.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      <strong>For Forge:</strong> Visit <a href="https://files.minecraftforge.net/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">minecraftforge.net</a>, select your version, download the installer, and run it.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Download MaLiLib Library (Required Dependency)</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Litematica REQUIRES MaLiLib to work. Go to <a href="https://www.curseforge.com/minecraft/mc-mods/malilib" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">CurseForge</a> or <a href="https://modrinth.com/mod/malilib" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Modrinth</a>.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Download the version that matches BOTH your Minecraft version AND your mod loader (Fabric/Forge). Save the .jar file.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Download Litematica Mod</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Visit <a href="https://www.curseforge.com/minecraft/mc-mods/litematica" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">CurseForge</a> or <a href="https://modrinth.com/mod/litematica" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Modrinth</a>.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Download the version matching your Minecraft version and mod loader. Save the .jar file.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    4
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Locate Your Mods Folder</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      <strong>Windows:</strong> Press <kbd className="px-2 py-1 bg-card rounded text-xs">Win + R</kbd>, type <code className="bg-card px-2 py-1 rounded text-xs">%appdata%</code>, press Enter. Open <code className="bg-card px-2 py-1 rounded text-xs">.minecraft/mods/</code>
                    </p>
                    <p className="text-sm text-muted-foreground mb-2">
                      <strong>Mac:</strong> Open Finder, press <kbd className="px-2 py-1 bg-card rounded text-xs">Cmd + Shift + G</kbd>, paste <code className="bg-card px-2 py-1 rounded text-xs">~/Library/Application Support/minecraft/mods/</code>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      <strong>Linux:</strong> Navigate to <code className="bg-card px-2 py-1 rounded text-xs">~/.minecraft/mods/</code>
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">If the "mods" folder doesn't exist, create it manually!</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    5
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Install Both Mods</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Copy BOTH .jar files (MaLiLib AND Litematica) into the mods folder. Do NOT unzip them!
                    </p>
                    <p className="text-xs text-muted-foreground italic">
                      The files should be named something like "malilib-fabric-1.20.1-0.16.3.jar" and "litematica-fabric-1.20.1-0.15.3.jar"
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    6
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Create Schematics Folder</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      In the <code className="bg-card px-2 py-1 rounded text-xs">.minecraft</code> folder, create a new folder called <code className="bg-card px-2 py-1 rounded text-xs">schematics</code> (if it doesn't exist).
                    </p>
                    <p className="text-sm text-muted-foreground">
                      This is where you'll place all your .litematic files to access them in-game.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    7
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Launch Minecraft</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Open Minecraft Launcher. In the profile dropdown, select the Fabric/Forge profile you installed. Click Play.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Once in the main menu, click "Mods" to verify Litematica and MaLiLib appear in the list.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                  <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                    8
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Test It Works</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Join any world or server. Press <kbd className="px-2 py-1 bg-card rounded text-xs">M</kbd> key. If the Litematica menu opens, congratulations! 🎉
                    </p>
                    <p className="text-sm text-muted-foreground">
                      If nothing happens, double-check you installed both mods for the correct version and mod loader.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-accent/10 rounded-lg border-l-4 border-accent">
                <h4 className="font-bold text-accent-foreground mb-2 flex items-center gap-2">
                  <Lightbulb className="h-5 w-5" />
                  Installation Checklist
                </h4>
                <ul className="space-y-1 text-sm text-accent-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Fabric/Forge installed for correct Minecraft version
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    MaLiLib .jar file in mods folder
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Litematica .jar file in mods folder
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Schematics folder created in .minecraft
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Both mods appear in Minecraft mods list
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Step-by-Step Usage Tutorial */}
        <Card className="mb-16 block-shadow border-0 bg-gradient-to-br from-accent/5 to-primary/5">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Book className="h-7 w-7 text-primary" />
              <CardTitle className="text-2xl font-minecraft text-primary">Complete Usage Tutorial</CardTitle>
            </div>
            <CardDescription>Follow these steps to successfully use a schematic</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">1</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Download and Place Schematic File</h4>
                  <p className="text-sm text-muted-foreground mb-2">Download the .litematic file from our builds page. Place it in: <code className="bg-muted px-2 py-1 rounded text-xs">.minecraft/schematics/</code></p>
                  <p className="text-xs text-muted-foreground italic">Tip: You can organize files in subfolders within the schematics directory</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">2</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Load Schematic in Game</h4>
                  <p className="text-sm text-muted-foreground mb-2">Launch Minecraft and join your world. Press <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">M</kbd> to open Litematica menu, then click "Load Schematics"</p>
                  <p className="text-xs text-muted-foreground italic">If your file doesn't appear, click the folder icon to refresh</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">3</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Select and Load</h4>
                  <p className="text-sm text-muted-foreground mb-2">Find your schematic in the list and click on it, then click the "Load" button at the bottom</p>
                  <p className="text-xs text-muted-foreground italic">The schematic is now loaded but not yet placed in your world</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">4</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Position the Schematic</h4>
                  <p className="text-sm text-muted-foreground mb-2">The schematic will appear as a preview. Move to where you want to build, then press <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">M</kbd> + <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">P</kbd> for placement menu</p>
                  <p className="text-xs text-muted-foreground italic">Use the move tool to adjust position. Arrow keys nudge it one block at a time</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">5</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Check Material List</h4>
                  <p className="text-sm text-muted-foreground mb-2">In the placement menu, click "Material List" to see all required blocks. Gather these materials before building</p>
                  <p className="text-xs text-muted-foreground italic">The list shows exact quantities and highlights what you're missing</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">6</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Start Building</h4>
                  <p className="text-sm text-muted-foreground mb-2">Press <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">ESC</kbd> to close menus. You'll see the holographic overlay. Place blocks following the ghost blocks</p>
                  <p className="text-xs text-muted-foreground italic">Pro tip: Enable Easy Place mode (M → Config → easyPlaceMode) to place blocks by right-clicking</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">7</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Use Layer Mode (Optional)</h4>
                  <p className="text-sm text-muted-foreground mb-2">Press <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">M</kbd> → Render Settings → Enable "Render Layers". Use scroll wheel to move through layers</p>
                  <p className="text-xs text-muted-foreground italic">Perfect for building tall structures one layer at a time</p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-card rounded-lg border border-border">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">8</div>
                <div className="flex-1">
                  <h4 className="font-bold mb-2">Verify Your Build</h4>
                  <p className="text-sm text-muted-foreground mb-2">Enable "Schematic Verifier" overlay in render settings. Misplaced blocks show in red, missing blocks in orange</p>
                  <p className="text-xs text-muted-foreground italic">This helps you spot mistakes and ensures accuracy</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Keybinds Reference */}
        <Card className="mb-16 block-shadow border-0">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Keyboard className="h-7 w-7 text-primary" />
              <CardTitle className="text-2xl font-minecraft text-primary">Essential Keybinds</CardTitle>
            </div>
            <CardDescription>Master these shortcuts for efficient building</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {keybinds.map((bind, index) => (
                <div key={index} className="flex items-start gap-4 p-4 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                  <kbd className="px-3 py-2 bg-card border-2 border-border rounded font-mono text-sm font-bold min-w-[80px] text-center shadow-sm">
                    {bind.key}
                  </kbd>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">{bind.action}</h4>
                    <p className="text-xs text-muted-foreground">{bind.description}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 p-4 bg-accent/10 rounded-lg border-l-4 border-accent">
              <p className="text-sm text-accent-foreground">
                <strong>Note:</strong> All keybinds can be customized in Options → Controls → Litematica
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Mid-page Ad */}
        <div className="mb-16 rounded-lg overflow-hidden bg-muted/30 p-2">
          <AdBanner adSlot="YOUR_BANNER_SLOT" className="rounded-lg" />
        </div>

        {/* Advanced Tips */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold font-minecraft text-primary mb-8 text-center">
            Advanced Tips & Tricks
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {advancedTips.map((tip, index) => (
              <Card key={index} className="block-shadow border-0 hover-lift">
                <CardHeader>
                  <div className="bg-accent/10 rounded-block p-3 mb-3 inline-block">
                    <tip.icon className="h-6 w-6 text-accent" />
                  </div>
                  <CardTitle className="text-lg">{tip.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Configuration Guide */}
        <Card className="mb-16 block-shadow border-0">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Settings className="h-7 w-7 text-primary" />
              <CardTitle className="text-2xl font-minecraft text-primary">Important Settings</CardTitle>
            </div>
            <CardDescription>Optimize Litematica for your workflow</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 bg-muted/30 rounded-lg space-y-2">
                <h4 className="font-bold flex items-center gap-2">
                  <Zap className="h-4 w-4 text-accent" />
                  Easy Place Mode
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>Path:</strong> M → Config → Generic → easyPlaceMode
                </p>
                <p className="text-sm text-muted-foreground">
                  Enable this to automatically place blocks when right-clicking with the correct item. Essential for fast building!
                </p>
              </div>

              <div className="p-4 bg-muted/30 rounded-lg space-y-2">
                <h4 className="font-bold flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-accent" />
                  Render Layers
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>Path:</strong> M → Config → Visuals → enableRendering → renderLayers
                </p>
                <p className="text-sm text-muted-foreground">
                  Shows one layer at a time. Use scroll wheel to navigate layers. Perfect for complex builds.
                </p>
              </div>

              <div className="p-4 bg-muted/30 rounded-lg space-y-2">
                <h4 className="font-bold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  Schematic Verifier
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>Path:</strong> M → Config → Visuals → enableSchematicRendering → schematicVerifier
                </p>
                <p className="text-sm text-muted-foreground">
                  Highlights misplaced (red) and missing (orange) blocks. Helps ensure perfect accuracy.
                </p>
              </div>

              <div className="p-4 bg-muted/30 rounded-lg space-y-2">
                <h4 className="font-bold flex items-center gap-2">
                  <MousePointer className="h-4 w-4 text-accent" />
                  Pick Block from Schematic
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>Path:</strong> M → Config → Generic → pickBlockEnabled
                </p>
                <p className="text-sm text-muted-foreground">
                  Middle-click on schematic blocks to pick them, even if you don't have them in inventory.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Troubleshooting */}
        <Card className="mb-16 block-shadow border-0">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Wrench className="h-7 w-7 text-primary" />
              <CardTitle className="text-2xl font-minecraft text-primary">Troubleshooting</CardTitle>
            </div>
            <CardDescription>Solutions to common problems</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {troubleshooting.map((item, index) => (
              <div key={index} className="p-4 bg-muted/30 rounded-lg border-l-4 border-accent/50 hover:border-accent transition-colors">
                <h4 className="font-bold text-destructive mb-2 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {item.problem}
                </h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Solution:</strong> {item.solution}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Video Resources */}
        <Card className="mb-16 block-shadow border-0 bg-gradient-to-br from-primary/5 to-accent/5">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Video className="h-7 w-7 text-primary" />
              <CardTitle className="text-2xl font-minecraft text-primary">Video Tutorials</CardTitle>
            </div>
            <CardDescription>Visual guides for different learning styles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-muted-foreground">
              Prefer watching videos? Check out these comprehensive YouTube tutorials that cover everything from installation to advanced techniques:
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground ml-4">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">▸</span>
                <span>Search "Litematica tutorial" on YouTube for complete installation guides</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">▸</span>
                <span>Look for tutorials specific to your Minecraft version</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">▸</span>
                <span>Watch creator-specific tutorials for building techniques and tips</span>
              </li>
            </ul>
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
