import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Book, Download, Play, ExternalLink, CheckCircle2, AlertCircle, Keyboard, Settings, Wrench, Video, FileText, Lightbulb, Zap, MousePointer, Package, Palette, Sparkles, BookOpen, Box, Monitor } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AdBanner } from '@/components/ads';
import { ResourcesHub } from '@/components/resources';

const LitematicaGuidePage = () => {
  const [activeTab, setActiveTab] = useState('resources');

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

  // Installation tutorial data
  const modInstallSteps = [
    { title: "Install a Mod Loader", detail: "Download Fabric Installer from fabricmc.net (recommended) or Forge from minecraftforge.net. Run the installer, select your Minecraft version, and click Install. This creates a new profile in your Minecraft launcher." },
    { title: "Locate the Mods Folder", detail: "Press Windows+R → type %appdata% → Enter → open .minecraft → open mods folder. If the 'mods' folder doesn't exist, create it. On Mac: ~/Library/Application Support/minecraft/mods/" },
    { title: "Download Your Mod", detail: "Visit Modrinth (modrinth.com) or CurseForge. Search for the mod you want, select the version matching your Minecraft version AND mod loader (Fabric/Forge), then download the .jar file." },
    { title: "Install the Mod", detail: "Move the downloaded .jar file into the mods folder. Do NOT unzip it! Some mods require dependencies (e.g., Litematica needs MaLiLib, many Fabric mods need Fabric API). Check the mod page for required dependencies." },
    { title: "Launch & Configure", detail: "Open Minecraft Launcher → select the Fabric/Forge profile → Play. Once in-game, install Mod Menu (Fabric) to easily configure mods from the main menu. Most mods have in-game settings you can customize." },
  ];

  const shaderInstallSteps = [
    { title: "Install Iris Shaders (Recommended)", detail: "Download Iris Shaders from modrinth.com/mod/iris. It comes bundled with Sodium for best performance. Place the iris .jar file in your mods folder. Alternatively, you can use OptiFine, but Iris+Sodium is recommended for better FPS." },
    { title: "Download a Shader Pack", detail: "Visit Modrinth Shaders section or the shader's official website. Download the shader pack file (usually a .zip file). Popular choices: Complementary Reimagined (balanced), BSL (colorful), Nostalgia (lightweight)." },
    { title: "Install the Shader Pack", detail: "Place the downloaded .zip file in .minecraft/shaderpacks/ folder. Do NOT unzip the shader pack. If the shaderpacks folder doesn't exist, launch the game once with Iris installed and it will be created automatically." },
    { title: "Enable Shaders In-Game", detail: "Launch Minecraft → Options → Video Settings → Shader Packs. Select your shader from the list and click 'Apply'. You can also press K in-game to quickly toggle shaders on/off." },
    { title: "Optimize Performance", detail: "If FPS is low: reduce render distance, lower shader quality in shader settings (usually accessible via the shader pack's config), or try a lighter shader pack. Sodium handles most optimizations automatically with Iris." },
  ];

  const modpackInstallSteps = [
    { title: "Choose a Launcher", detail: "Install one of these modpack launchers: Modrinth App (modrinth.com/app), Prism Launcher (prismlauncher.org), CurseForge App (curseforge.com/app), or ATLauncher. Modrinth App and Prism Launcher are recommended for ease of use." },
    { title: "Find Your Modpack", detail: "Open your launcher and search for the modpack by name. You can also import a modpack from a .mrpack or .zip file if you downloaded it manually. Most launchers have a built-in search/browse feature." },
    { title: "Install the Modpack", detail: "Click 'Install' on the modpack page in your launcher. The launcher will automatically download all mods, configs, and resource packs included in the modpack. This may take a few minutes depending on the modpack size." },
    { title: "Allocate Memory", detail: "Most modpacks need more RAM than vanilla. In your launcher settings, set Minecraft to use at least 4-6 GB of RAM (8 GB for large modpacks). Don't allocate more than half your total system RAM." },
    { title: "Launch & Play", detail: "Click Play! The launcher handles everything. All mods are pre-configured to work together. If you want to add extra mods, check compatibility with the modpack's mod loader version (usually listed on the modpack page)." },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Litematica Guide — Install, Load Schematics &amp; FAQ | Craft &amp; Build</title>
        <meta name="description" content="Install Litematica, load schematics, learn keybinds, troubleshoot common issues, and explore mods, shaders, and modpacks for Minecraft." />
        <link rel="canonical" href="https://craftech26.lovable.app/litematica-guide" />
        <meta property="og:title" content="Litematica Guide — Craft & Build" />
        <meta property="og:description" content="Install Litematica, load schematics, keybinds, troubleshooting, and Minecraft resource hub." />
        <meta property="og:url" content="https://craftech26.lovable.app/litematica-guide" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": faqs.map((f) => ({
            "@type": "Question",
            "name": f.question,
            "acceptedAnswer": { "@type": "Answer", "text": f.answer },
          })),
        })}</script>
      </Helmet>
      <Navigation />
      
      <main className="container mx-auto px-4 pt-24 pb-16 3xl:max-w-[1800px] 4k:max-w-[2400px]">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="rounded-block font-bold px-4 py-2">
              <Sparkles className="w-4 h-4 mr-1" />
              Minecraft Resources Hub
            </Badge>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl 3xl:text-6xl font-bold font-minecraft text-primary mb-4">
            MINECRAFT TOOLS & RESOURCES
          </h1>
          <p className="text-base md:text-lg 3xl:text-xl text-muted-foreground max-w-3xl 3xl:max-w-4xl mx-auto">
            Discover the best mods, shaders, and tools for building, creating content, and enhancing your Minecraft experience. 
            Everything you need to become a better builder.
          </p>
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-3 h-12">
            <TabsTrigger value="resources" className="text-sm md:text-base">
              <Package className="w-4 h-4 mr-1 md:mr-2" />
              <span className="hidden xs:inline">Mods & Shaders</span>
              <span className="xs:hidden">Mods</span>
            </TabsTrigger>
            <TabsTrigger value="tutorial" className="text-sm md:text-base">
              <Monitor className="w-4 h-4 mr-1 md:mr-2" />
              <span className="hidden xs:inline">Install Guide</span>
              <span className="xs:hidden">Install</span>
            </TabsTrigger>
            <TabsTrigger value="guide" className="text-sm md:text-base">
              <BookOpen className="w-4 h-4 mr-1 md:mr-2" />
              <span className="hidden xs:inline">Litematica</span>
              <span className="xs:hidden">Litematica</span>
            </TabsTrigger>
          </TabsList>

          {/* Resources Tab */}
          <TabsContent value="resources" className="mt-8">
            <AdBanner adSlot="YOUR_BANNER_SLOT" className="mb-8" />
            <ResourcesHub />
            <AdBanner adSlot="YOUR_BANNER_SLOT" className="mt-12" />
          </TabsContent>

          {/* Installation Tutorial Tab */}
          <TabsContent value="tutorial" className="mt-8 space-y-12">
            <AdBanner adSlot="YOUR_BANNER_SLOT" />

            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl 3xl:text-4xl font-bold font-minecraft text-primary mb-3">
                HOW TO INSTALL
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Step-by-step guides for installing mods, shaders, and modpacks. Follow along to get your Minecraft set up perfectly.
              </p>
            </div>

            {/* Mods Installation */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-block bg-primary/10">
                    <Package className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Installing Mods</CardTitle>
                    <CardDescription>Add individual mods to enhance your Minecraft experience</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {modInstallSteps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                    <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{step.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.detail}</p>
                    </div>
                  </div>
                ))}
                <div className="bg-accent/10 rounded-block p-4 border-l-4 border-accent mt-4">
                  <p className="text-sm font-medium">
                    💡 <strong>Pro Tip:</strong> Always install Mod Menu (Fabric) for easy mod configuration, and check if your mod requires any dependency libraries like Fabric API or MaLiLib.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Shaders Installation */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-block bg-accent/10">
                    <Palette className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Installing Shaders</CardTitle>
                    <CardDescription>Transform your Minecraft visuals with shader packs</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {shaderInstallSteps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                    <div className="bg-accent text-accent-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{step.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.detail}</p>
                    </div>
                  </div>
                ))}
                <div className="bg-primary/10 rounded-block p-4 border-l-4 border-primary mt-4">
                  <p className="text-sm font-medium">
                    💡 <strong>Pro Tip:</strong> Use Iris + Sodium for the best shader performance on Fabric. The combo gives you shaders with significantly better FPS than OptiFine.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Modpacks Installation */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-block bg-gradient-to-br from-primary/20 to-accent/20">
                    <Box className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Installing Modpacks</CardTitle>
                    <CardDescription>Get a curated collection of mods pre-configured and ready to play</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {modpackInstallSteps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                    <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{step.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.detail}</p>
                    </div>
                  </div>
                ))}
                <div className="bg-accent/10 rounded-block p-4 border-l-4 border-accent mt-4">
                  <p className="text-sm font-medium">
                    💡 <strong>Pro Tip:</strong> Modpacks are the easiest way to get started! Everything is pre-configured, so you don't need to worry about mod compatibility or settings.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Common Issues */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Wrench className="h-7 w-7 text-primary" />
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Common Issues</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="crash">
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="font-semibold">Game crashes on startup</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      Check that ALL mods match your Minecraft version and mod loader (Fabric/Forge). Mixing Fabric and Forge mods will crash. Also ensure required dependencies are installed (check mod pages for "requires" section).
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="version">
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="font-semibold">Mod says "incompatible version"</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      Download the exact version of the mod for your Minecraft version. For example, a mod for 1.20.1 may not work on 1.20.4. Check the mod's download page and select the correct game version.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="shaders-lag">
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="font-semibold">Shaders cause low FPS</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      Try a lighter shader pack (Nostalgia, Super Duper Vanilla, or MakeUp Ultra Fast). Lower render distance to 8-12 chunks. Make sure you're using Iris+Sodium, not OptiFine. Close other GPU-intensive programs.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="modpack-ram">
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="font-semibold">Modpack runs out of memory</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      Increase allocated RAM in your launcher settings. Most modpacks need 4-6 GB minimum. Go to launcher settings → Java/JVM arguments → change "-Xmx" value (e.g., -Xmx6G for 6GB). Don't exceed half your total system RAM.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            <AdBanner adSlot="YOUR_BANNER_SLOT" />
          </TabsContent>

          {/* Litematica Guide Tab */}
          <TabsContent value="guide" className="mt-8 space-y-12">
            <AdBanner adSlot="YOUR_BANNER_SLOT" />

            {/* Requirements Section */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Requirements</CardTitle>
                <CardDescription>What you'll need before getting started</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {requirements.map((req, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                      {req.met ? (
                        <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-accent flex-shrink-0" />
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
            <div>
              <h2 className="text-2xl md:text-3xl font-bold font-minecraft text-primary mb-8 text-center">
                Quick Start Guide
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {steps.map((step) => (
                  <Card key={step.step} className="text-center hover-lift block-shadow border-0 bg-card-pattern">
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
                      <CardDescription className="text-sm leading-relaxed">{step.description}</CardDescription>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Detailed Guide Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
              <Card className="block-shadow border-0">
                <CardHeader>
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">What is Litematica?</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-muted-foreground">
                  <p>Litematica is a powerful Minecraft mod that allows you to create, save, and load schematic files. It provides a holographic overlay in your world that shows you exactly where to place each block.</p>
                  <p>With Litematica, you can build complex structures with precision and speed. It's especially useful for recreating builds from tutorials or sharing your own creations with the community.</p>
                  <div className="bg-primary/10 rounded-block p-4 border-l-4 border-primary">
                    <p className="text-foreground font-medium">💡 Pro Tip: Use the Easy Place mode to automatically place blocks when you right-click with the correct item in hand!</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="block-shadow border-0">
                <CardHeader>
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Detailed Installation Guide</CardTitle>
                  <CardDescription>Follow these exact steps for a successful installation</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                      <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">1</div>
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
                      <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">2</div>
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2">Download MaLiLib Library (Required)</h4>
                        <p className="text-sm text-muted-foreground">Litematica REQUIRES MaLiLib to work. Download from <a href="https://modrinth.com/mod/malilib" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Modrinth</a> matching your MC version and mod loader.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                      <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">3</div>
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2">Download Litematica Mod</h4>
                        <p className="text-sm text-muted-foreground">Get it from <a href="https://modrinth.com/mod/litematica" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Modrinth</a>. Match your Minecraft version and mod loader.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-lg">
                      <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">4</div>
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2">Install Both Mods</h4>
                        <p className="text-sm text-muted-foreground">Copy both .jar files to <code className="bg-card px-2 py-1 rounded text-xs">.minecraft/mods/</code>. Don't unzip them!</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Keybinds Reference */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Keyboard className="h-7 w-7 text-primary" />
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Essential Keybinds</CardTitle>
                </div>
                <CardDescription>Master these shortcuts for efficient building</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {keybinds.map((bind, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                      <kbd className="px-3 py-2 bg-card border-2 border-border rounded font-mono text-sm font-bold min-w-[80px] text-center shadow-sm">{bind.key}</kbd>
                      <div className="flex-1">
                        <h4 className="font-semibold mb-1">{bind.action}</h4>
                        <p className="text-xs text-muted-foreground">{bind.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <AdBanner adSlot="YOUR_BANNER_SLOT" />

            {/* Advanced Tips */}
            <div>
              <h2 className="text-2xl md:text-3xl font-bold font-minecraft text-primary mb-8 text-center">
                Advanced Tips & Tricks
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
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

            {/* Troubleshooting */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Wrench className="h-7 w-7 text-primary" />
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Troubleshooting</CardTitle>
                </div>
                <CardDescription>Solutions to common problems</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {troubleshooting.map((item, index) => (
                    <AccordionItem key={index} value={`item-${index}`}>
                      <AccordionTrigger className="text-left hover:no-underline">
                        <span className="font-semibold">{item.problem}</span>
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">{item.solution}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>

            {/* FAQ Section */}
            <Card className="block-shadow border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Book className="h-7 w-7 text-primary" />
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Frequently Asked Questions</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, index) => (
                    <AccordionItem key={index} value={`faq-${index}`}>
                      <AccordionTrigger className="text-left hover:no-underline">
                        <span className="font-semibold">{faq.question}</span>
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>

            {/* Video Tutorial Section */}
            <Card className="block-shadow border-0 bg-gradient-to-br from-accent/5 to-primary/5">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Video className="h-7 w-7 text-primary" />
                  <CardTitle className="text-xl md:text-2xl font-minecraft text-primary">Video Tutorial</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p className="text-muted-foreground">Prefer watching? Check out our video guide for a complete walkthrough of Litematica.</p>
                <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block" onClick={() => window.open('https://youtube.com/@CrafTech26', '_blank')}>
                  <Video className="mr-2 h-5 w-5" />
                  Watch on YouTube
                </Button>
              </CardContent>
            </Card>

            <AdBanner adSlot="YOUR_BANNER_SLOT" />
          </TabsContent>
        </Tabs>
      </main>
      
      <Footer />
    </div>
  );
};

export default LitematicaGuidePage;
