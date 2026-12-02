import { DetailsSkeleton } from "@/components/Skeletons";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { AdGatedDownload } from "@/components/ads";
import { Box, Download, ArrowLeft, Layers, Share2 } from "lucide-react";
import type { AssetRow } from "@/components/assets/AssetCard";
import MaterialList from "@/components/MaterialList";
import AssetGallery from "@/components/assets/AssetGallery";
import { fetchPublicAsset } from "@/lib/publicAsset";


interface AssetImage {
  id: string;
  image_url: string;
  display_order: number;
}

const AssetDetails = () => {
  const { id } = useParams<{ id: string }>();
  const [asset, setAsset] = useState<(AssetRow & { mc_version: string | null }) | null>(null);
  const [images, setImages] = useState<AssetImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadOpen, setDownloadOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setDownloadOpen(false);
    (async () => {
      const [{ data: a }, { data: imgs }] = await Promise.all([
        fetchPublicAsset(id),
        supabase.from("asset_images").select("*").eq("asset_id", id).order("display_order"),
      ]);
      if (cancelled) return;
      const row = a as unknown as (AssetRow & { mc_version: string | null }) | null;
      setAsset(row);
      setImages((imgs as AssetImage[]) || []);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleShare = async () => {
    if (!asset) return;
    const url = `https://craftech26.lovable.app/assets/${asset.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: asset.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast({ title: "Link copied" });
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast({ title: "Could not share", description: "You can copy this page's address instead.", variant: "destructive" });
    }
  };

  const handleDownload = async () => {
    if (!asset?.schematic_file_url) return;
    try {
      const { data, error } = await supabase.functions.invoke("download-asset", { body: { assetId: asset.id } });
      if (error) throw error;
      if (data instanceof Blob) {
        const url = URL.createObjectURL(data);
        const link = document.createElement("a");
        link.href = url;
        link.download = asset.schematic_file_url.split("/").pop()?.split("?")[0] || "asset.schematic";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else if (data?.url === asset.schematic_file_url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
      } else throw new Error("Download unavailable");
      toast({ title: "Download started", description: asset.name });
    } catch (e) {
      toast({ title: "Download failed", description: "Please try again.", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 pt-24 pb-16 "><DetailsSkeleton /></main>
        <Footer />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 pt-24 pb-16 text-center">
          <Helmet><title>Asset not found — Craft &amp; Build</title><meta name="robots" content="noindex, nofollow" /></Helmet>
          <h1 className="text-2xl font-bold mb-4">Asset not found</h1>
          <Button asChild variant="outline">
            <Link to="/assets">Back to assets</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const dims =
    asset.width && asset.height && asset.length ? `${asset.width}×${asset.height}×${asset.length}` : "—";
  const gallery = [
    ...(asset.thumbnail_url ? [asset.thumbnail_url] : []),
    ...images.map((i) => i.image_url),
  ];

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{`${asset.name} — Minecraft Asset | Craft & Build`}</title>
        <meta
          name="description"
          content={(asset.description || `Download the ${asset.name} Minecraft build asset and preview it in 3D.`).slice(0, 155)}
        />
        <link rel="canonical" href={`https://craftech26.lovable.app/assets/${asset.id}`} />
        <meta property="og:title" content={`${asset.name} — Minecraft Asset`} />
        <meta property="og:description" content={(asset.description || `Download the ${asset.name} Minecraft asset and preview it in 3D.`).slice(0, 155)} />
        <meta property="og:url" content={`https://craftech26.lovable.app/assets/${asset.id}`} />
        <meta name="twitter:title" content={`${asset.name} — Minecraft Asset`} />
        <meta name="twitter:description" content={(asset.description || `Download the ${asset.name} Minecraft asset and preview it in 3D.`).slice(0, 155)} />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: asset.name,
            description: asset.description || undefined,
            url: `https://craftech26.lovable.app/assets/${asset.id}`,
          })}
        </script>
      </Helmet>
      <Navigation />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/assets">
            <ArrowLeft className="h-4 w-4 mr-2" /> All assets
          </Link>
        </Button>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 min-w-0 space-y-4">
            <AssetGallery key={asset.id} images={gallery} name={asset.name} />

            <Card className="glass border-0">
              <CardHeader>
                <h1 className="text-lg font-semibold leading-none">{asset.name}</h1>
              </CardHeader>
              <CardContent className="space-y-3">
                {asset.description && <p className="text-muted-foreground">{asset.description}</p>}
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="capitalize">{asset.category}</Badge>
                  {asset.tags?.map((t) => (
                    <Badge key={t} variant="outline">{t}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {asset.schematic_file_url && (
              <MaterialList
                schematicUrl={asset.schematic_file_url}
                buildTitle={asset.name}
              />
            )}
          </div>


          <aside className="space-y-4">
            <Button variant="outline" className="w-full rounded-full" onClick={handleShare}>
              <Share2 className="h-4 w-4" /> Share asset
            </Button>
            <Card className="glass border-0">
              <CardHeader>
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" /> Size (W×H×L)
                  </span>
                  <span className="font-medium">{dims}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total blocks</span>
                  <span className="font-medium">{asset.total_blocks.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">MC version</span>
                  <span className="font-medium">{asset.mc_version || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Downloads</span>
                  <span className="font-medium">{asset.download_count}</span>
                </div>
              </CardContent>
            </Card>

            {asset.schematic_file_url && (
              <div className="space-y-2">
                <Button asChild className="w-full rounded-full">
                  <Link to={`/3d-view?file=${encodeURIComponent(asset.schematic_file_url)}`}>
                    <Box className="h-4 w-4 mr-2" /> Open in 3D Viewer
                  </Link>
                </Button>
                <Button variant="outline" className="w-full rounded-full" onClick={() => setDownloadOpen(true)}>
                  <Download className="h-4 w-4 mr-2" /> Download schematic
                </Button>
              </div>
            )}
          </aside>
        </div>
      </main>
      <AdGatedDownload
        open={downloadOpen}
        onOpenChange={setDownloadOpen}
        ads={1}
        seconds={10}
        title="Preparing your schematic download"
        onDownload={handleDownload}
      />
      <Footer />
    </div>
  );
};

export default AssetDetails;
