import { ListSkeleton } from "@/components/Skeletons";
import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import AdminAssetUpload from "./AdminAssetUpload";
import AdminAssetBulkUpload from "./AdminAssetBulkUpload";
import AssetEditDialog, { type EditableAsset } from "./AssetEditDialog";

interface AdminAsset extends EditableAsset {
  download_count: number;
  created_at: string;
}

export const AssetManager = () => {
  const [assets, setAssets] = useState<AdminAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminAsset | null>(null);
  const { toast } = useToast();

  const fetchAssets = useCallback(async () => {
    const { data, error } = await supabase
      .from("assets")
      .select("id, name, description, category, tags, mc_version, width, height, length, thumbnail_url, schematic_file_url, total_blocks, download_count, is_public, created_at")
      .order("created_at", { ascending: false });
    if (error) console.error(error);
    setAssets((data as AdminAsset[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  const toggleVisibility = async (asset: AdminAsset) => {
    const { error } = await supabase.from("assets").update({ is_public: !asset.is_public }).eq("id", asset.id);
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    fetchAssets();
  };

  const remove = async (asset: AdminAsset) => {
    if (!confirm(`Delete "${asset.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("assets").delete().eq("id", asset.id);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Asset deleted" });
    fetchAssets();
  };

  return (
    <Card className="bg-card border-0 block-shadow">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Assets</CardTitle>
        <div className="flex gap-2"><AdminAssetBulkUpload onUploaded={fetchAssets} /><AdminAssetUpload onUploaded={fetchAssets} /></div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <ListSkeleton rows={5} className="py-6" />
        ) : assets.length === 0 ? (
          <p className="text-muted-foreground text-sm py-6">No assets uploaded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Blocks</TableHead>
                  <TableHead>Downloads</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assets.map((asset) => (
                  <TableRow key={asset.id}>
                    <TableCell className="font-medium">{asset.name}</TableCell>
                    <TableCell className="capitalize">{asset.category}</TableCell>
                    <TableCell>{asset.total_blocks.toLocaleString()}</TableCell>
                    <TableCell>{asset.download_count}</TableCell>
                    <TableCell>
                      <Badge variant={asset.is_public ? "secondary" : "outline"}>
                        {asset.is_public ? "Public" : "Hidden"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button variant="ghost" size="icon" aria-label="Edit asset" onClick={() => setEditing(asset)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={asset.is_public ? "Hide asset" : "Publish asset"}
                        onClick={() => toggleVisibility(asset)}
                      >
                        {asset.is_public ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Delete asset" onClick={() => remove(asset)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <AssetEditDialog asset={editing} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} onSaved={fetchAssets} />
    </Card>
  );
};

export default AssetManager;
