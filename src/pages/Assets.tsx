import { CardGridSkeleton } from "@/components/Skeletons";
import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import AssetCard, { AssetRow } from "@/components/assets/AssetCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, X } from "lucide-react";
import { AdBanner, AdInFeed } from "@/components/ads";
import { useAdminMode } from "@/contexts/AdminModeContext";
import AdminAssetUpload from "@/components/admin/AdminAssetUpload";

export const ASSET_CATEGORIES = [
  "Trees",
  "Roofs",
  "Interiors",
  "Farms",
  "Statues",
  "Redstone",
  "Misc",
];

const Assets = () => {
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [showUpload, setShowUpload] = useState(false);
  const { isAdmin } = useAdminMode();

  const fetchAssets = async () => {
    const { data, error } = await supabase
      .from("assets")
      .select("*")
      .eq("is_public", true)
      .order("created_at", { ascending: false });
    if (error) console.error("Error fetching assets:", error);
    setAssets((data as unknown as AssetRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filtered = useMemo(() => {
    let list = assets;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.description?.toLowerCase().includes(q) ||
          a.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (category !== "all") {
      list = list.filter((a) => a.category?.toLowerCase() === category.toLowerCase());
    }
    return [...list].sort((a, b) => {
      if (sortBy === "downloads") return b.download_count - a.download_count;
      if (sortBy === "smallest") return (a.total_blocks || 0) - (b.total_blocks || 0);
      return 0;
    });
  }, [assets, search, category, sortBy]);

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Minecraft Build Assets — Trees, Roofs &amp; Details</title>
        <meta
          name="description"
          content="Download small reusable Minecraft build components — trees, roofs, interiors, farms and statues — as schematics you can preview in 3D."
        />
        <link rel="canonical" href="https://craftech26.lovable.app/assets" />
        <meta property="og:title" content="Minecraft Build Assets — Craft & Build" />
        <meta property="og:description" content="Reusable Minecraft build components as downloadable schematics." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://craftech26.lovable.app/assets" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <Navigation />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-bold text-primary font-minecraft mb-3">ASSETS LIBRARY</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Small, reusable build components — trees, roofs, interiors and more. Preview in 3D, then drop them into
            your world.
          </p>
        </header>

        <AdBanner className="mb-8" />

        {isAdmin && (
          <div className="mb-8">
            <Button
              variant={showUpload ? "outline" : "default"}
              className="rounded-full"
              onClick={() => setShowUpload((v) => !v)}
            >
              {showUpload ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              {showUpload ? "Close uploader" : "Upload asset"}
            </Button>
            {showUpload && (
              <div className="mt-4">
                <AdminAssetUpload
                  onUploaded={() => {
                    fetchAssets();
                    setShowUpload(false);
                  }}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full md:w-[190px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {ASSET_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full md:w-[190px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="downloads">Most downloaded</SelectItem>
              <SelectItem value="smallest">Smallest first</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <Button
            variant={category === "all" ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setCategory("all")}
          >
            All
          </Button>
          {ASSET_CATEGORIES.map((c) => (
            <Button
              key={c}
              variant={category === c ? "default" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => setCategory(c)}
            >
              {c}
            </Button>
          ))}
        </div>

        {loading ? (
          <CardGridSkeleton />
        ) : filtered.length === 0 ? (
          <p className="text-center py-12 text-muted-foreground">No assets found yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 gap-4 md:gap-6">
            {filtered.map((asset, index) => (
              <div key={asset.id}>
                <AssetCard asset={asset} />
                {(index + 1) % 6 === 0 && index !== filtered.length - 1 && (
                  <div className="col-span-1 md:col-span-2 lg:col-span-3 mt-4">
                    <AdInFeed />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Assets;
