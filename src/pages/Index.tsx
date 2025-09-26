import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import { EnhancedFeaturedBuilds } from "@/components/EnhancedFeaturedBuilds";
import CommunityShowcase from "@/components/CommunityShowcase";
import LitematicaGuide from "@/components/LitematicaGuide";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Hero />
      <EnhancedFeaturedBuilds />
      <CommunityShowcase />
      <LitematicaGuide />
      <Footer />
    </div>
  );
};

export default Index;
