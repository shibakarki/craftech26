import Navigation from "@/components/Navigation";
import { Helmet } from "react-helmet-async";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import FeatureHighlights from "@/components/FeatureHighlights";
import SecondaryCTA from "@/components/SecondaryCTA";
import { EnhancedFeaturedBuilds } from "@/components/EnhancedFeaturedBuilds";
import AssetsSection from "@/components/AssetsSection";
import CommunitySubmissions from "@/components/CommunitySubmissions";
import CommunityShowcase from "@/components/CommunityShowcase";
import LitematicaGuide from "@/components/LitematicaGuide";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Craft &amp; Build — Minecraft Builds &amp; Tools</title>
        <meta name="description" content="Browse Minecraft builds, download schematics and worlds, and follow Litematica tutorials on Craft &amp; Build." />
        <link rel="canonical" href="https://craftech26.lovable.app/" />
        <meta property="og:title" content="Craft & Build — Minecraft Builds & Tools" />
        <meta property="og:description" content="Browse Minecraft builds, download schematics and worlds, and follow Litematica tutorials." />
        <meta property="og:url" content="https://craftech26.lovable.app/" />
      </Helmet>
      <Navigation />
      <main id="page-content">
      <Hero />
      <HowItWorks />
      <FeatureHighlights />
      <EnhancedFeaturedBuilds />
      <AssetsSection />
      <CommunitySubmissions />
      <CommunityShowcase />
      <LitematicaGuide />
      <SecondaryCTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
