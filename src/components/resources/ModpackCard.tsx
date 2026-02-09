import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Package, Box, Star } from 'lucide-react';
import { MinecraftModpack } from '@/types/minecraft-resources';
import { minecraftMods } from '@/data/minecraft-resources';

interface ModpackCardProps {
  modpack: MinecraftModpack;
  onViewDetails?: (modpack: MinecraftModpack) => void;
}

export const ModpackCard = ({ modpack, onViewDetails }: ModpackCardProps) => {
  const categoryColors: Record<MinecraftModpack['category'], string> = {
    'building': 'bg-accent/20 text-accent',
    'performance': 'bg-primary/20 text-primary',
    'visual': 'bg-purple-500/20 text-purple-600 dark:text-purple-400',
    'all-in-one': 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
  };

  // Get included mod names
  const includedModNames = modpack.includedMods
    .map(modId => minecraftMods.find(m => m.id === modId)?.name)
    .filter(Boolean)
    .slice(0, 5);

  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-all duration-300 bg-card flex flex-col h-full">
      {/* Header with icon and title */}
      <div className="p-4 pb-0">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-block bg-gradient-to-br from-primary/20 to-accent/20 shrink-0">
            <Box className="w-6 h-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-foreground line-clamp-1">
                {modpack.name}
              </h3>
              {modpack.featured && (
                <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
              )}
            </div>
            <Badge className={`${categoryColors[modpack.category]} text-xs mt-1`}>
              {modpack.category.replace('-', ' ')}
            </Badge>
          </div>
        </div>
      </div>

      <CardContent className="flex-1 p-4">
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {modpack.description}
        </p>

        {/* Mod count and version */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
          <div className="flex items-center gap-1">
            <Package className="w-3.5 h-3.5" />
            <span>{modpack.modCount} mods</span>
          </div>
          <Badge variant="outline" className="text-xs">
            {modpack.modLoader}
          </Badge>
        </div>

        {/* Included mods preview */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Includes:</span>
          <div className="flex flex-wrap gap-1">
            {includedModNames.map((name, i) => (
              <Badge key={i} variant="secondary" className="text-xs py-0">
                {name}
              </Badge>
            ))}
            {modpack.includedMods.length > 5 && (
              <Badge variant="secondary" className="text-xs py-0">
                +{modpack.includedMods.length - 5} more
              </Badge>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mt-3">
          {modpack.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-xs text-muted-foreground">
              #{tag}
            </span>
          ))}
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button
          size="sm"
          className="w-full rounded-block"
          onClick={() => window.open(modpack.downloadUrl, '_blank')}
          disabled={modpack.downloadUrl === '#'}
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          {modpack.downloadUrl === '#' ? 'Coming Soon' : 'Download'}
        </Button>
      </CardFooter>
    </Card>
  );
};
