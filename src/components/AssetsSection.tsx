import { CardGridSkeleton } from "@/components/Skeletons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import AssetCard, { type AssetRow } from "@/components/assets/AssetCard";

export const AssetsSection = () => {
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const { data, error } = await supabase
          .from("assets")
          .select("*")
          .eq("is_public", true)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setAssets((data as unknown as AssetRow[]) || []);
      } catch (error) {
        console.error("Error fetching assets:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, []);

  if (loading) {
    return (
      <section id="assets" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <CardGridSkeleton count={3} />
        </div>
      </section>
    );
  }

  return (
    <section id="assets" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="rounded-block font-bold px-4 py-2">
              Assets Library
            </Badge>
          </div>
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            BUILD ASSETS
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Small, reusable build components — trees, roofs, interiors, farms and more.
            Preview them in 3D and drop them straight into your world.
          </p>
        </div>

        {/* Assets Grid - Show only 3 on homepage */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 gap-4 md:gap-6">
          {assets.slice(0, 3).map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>

        {/* View More Button */}
        {assets.length > 3 && (
          <div className="text-center mt-8">
            <Button
              onClick={() => (window.location.href = "/assets")}
              className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold"
            >
              View All Assets
            </Button>
          </div>
        )}

        {assets.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📦</div>
            <h3 className="text-xl font-semibold mb-2">No assets yet</h3>
            <p className="text-muted-foreground">
              Reusable build components will appear here soon.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default AssetsSection;
