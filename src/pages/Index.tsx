import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import FeatureHighlights from "@/components/FeatureHighlights";
import SecondaryCTA from "@/components/SecondaryCTA";
import { EnhancedFeaturedBuilds } from "@/components/EnhancedFeaturedBuilds";
import CommunitySubmissions from "@/components/CommunitySubmissions";
import CommunityShowcase from "@/components/CommunityShowcase";
import LitematicaGuide from "@/components/LitematicaGuide";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Hero />
      <HowItWorks />
      <FeatureHighlights />
      <EnhancedFeaturedBuilds />
      <CommunitySubmissions />
      <CommunityShowcase />
      <LitematicaGuide />
      <SecondaryCTA />
      <Footer />
    </div>
  );
};

export default Index;
