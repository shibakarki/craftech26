import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Box, Download, Layers } from "lucide-react";

export interface AssetRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  tags: string[] | null;
  thumbnail_url: string | null;
  schematic_file_url: string | null;
  width: number | null;
  height: number | null;
  length: number | null;
  total_blocks: number;
  download_count: number;
}

const AssetCard = ({ asset }: { asset: AssetRow }) => {
  const dims =
    asset.width && asset.height && asset.length
      ? `${asset.width}×${asset.height}×${asset.length}`
      : null;

  return (
    <article className="glass glass-sheen rounded-2xl overflow-hidden flex flex-col group">
      <Link to={`/assets/${asset.id}`} className="block relative aspect-video overflow-hidden bg-muted/40">
        {asset.thumbnail_url ? (
          <img
            src={asset.thumbnail_url}
            alt={`${asset.name} Minecraft asset thumbnail`}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Box className="h-8 w-8" />
          </div>
        )}
        <Badge variant="secondary" className="absolute top-2 left-2 capitalize">
          {asset.category}
        </Badge>
      </Link>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          <h3 className="font-semibold text-foreground leading-tight line-clamp-1">
            <Link to={`/assets/${asset.id}`} className="hover:text-primary transition-colors">
              {asset.name}
            </Link>
          </h3>
          {asset.description && (
            <p className="text-sm text-muted-foreground line-clamp-1 mt-1">{asset.description}</p>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {dims && (
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5" /> {dims}
            </span>
          )}
          {asset.total_blocks > 0 && <span>{asset.total_blocks.toLocaleString()} blocks</span>}
          <span className="inline-flex items-center gap-1 ml-auto">
            <Download className="h-3.5 w-3.5" /> {asset.download_count}
          </span>
        </div>

        <Button asChild size="sm" className="mt-auto rounded-full">
          <Link to={`/assets/${asset.id}`}>
            <Box className="h-4 w-4 mr-2" /> View in 3D
          </Link>
        </Button>
      </div>
    </article>
  );
};

export default AssetCard;
