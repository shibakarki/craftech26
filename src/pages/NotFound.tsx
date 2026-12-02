import { Link, useLocation } from "react-router-dom";
import { Compass, ArrowLeft, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/Seo";
import { Helmet } from "react-helmet-async";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Seo title="Page not found — Craft & Build" description="Find Minecraft builds, assets and tools on Craft & Build." path={pathname} />
      <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet>
      <Navigation />
      <main className="flex-1 flex flex-col items-center justify-center px-4 pt-28 pb-16 text-center">
        <Compass className="h-14 w-14 text-muted-foreground mb-6" aria-hidden="true" />
        <p className="text-sm font-semibold text-muted-foreground mb-3">404</p>
        <h1 className="text-3xl sm:text-4xl font-bold mb-4">This chunk is missing</h1>
        <p className="text-muted-foreground max-w-md mb-8">That page may have moved or no longer exists.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild><Link to="/builds"><LayoutGrid />Browse builds</Link></Button>
          <Button asChild variant="outline"><Link to="/"><ArrowLeft />Back to home</Link></Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
