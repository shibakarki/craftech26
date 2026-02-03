import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, ExternalLink, Star } from 'lucide-react';
import { MinecraftMod } from '@/types/minecraft-resources';

interface ModCardProps {
  mod: MinecraftMod;
  onViewDetails: (mod: MinecraftMod) => void;
}

const popularityColors = {
  high: 'bg-tag-green text-tag-green-text',
  medium: 'bg-tag-blue text-tag-blue-text',
  low: 'bg-tag-orange text-tag-orange-text'
};

const categoryIcons = {
  building: '🏗️',
  utility: '🔧',
  performance: '⚡',
  visual: '✨'
};

export const ModCard = ({ mod, onViewDetails }: ModCardProps) => {
  return (
    <Card className="group hover-lift block-shadow border-0 bg-card overflow-hidden transition-all duration-300">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          {mod.thumbnailUrl ? (
            <img 
              src={mod.thumbnailUrl} 
              alt={mod.name}
              className="w-12 h-12 rounded-lg object-cover pixelated bg-muted flex-shrink-0"
              loading="lazy"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl">{categoryIcons[mod.category]}</span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <CardTitle className="text-lg font-bold truncate">{mod.name}</CardTitle>
              {mod.featured && (
                <Star className="w-4 h-4 text-accent fill-accent flex-shrink-0" />
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary" className={`text-xs ${popularityColors[mod.popularity]}`}>
                {mod.popularity === 'high' ? 'Popular' : mod.popularity === 'medium' ? 'Rising' : 'Niche'}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {mod.category}
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
          {mod.description}
        </p>
        
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {mod.modLoaders.map(loader => (
              <Badge 
                key={loader} 
                variant="secondary" 
                className="text-xs capitalize bg-muted"
              >
                {loader}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            MC: {mod.minecraftVersions.slice(0, 3).join(', ')}{mod.minecraftVersions.length > 3 && '...'}
          </p>
        </div>

        <div className="flex gap-2 pt-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 rounded-block"
            onClick={() => onViewDetails(mod)}
          >
            View Details
          </Button>
          <Button 
            size="sm" 
            className="flex-1 rounded-block"
            onClick={() => window.open(mod.downloadUrl, '_blank')}
          >
            <Download className="w-4 h-4 mr-1" />
            Download
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
