import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Star, Cpu, Gauge, Eye } from 'lucide-react';
import { MinecraftShader } from '@/types/minecraft-resources';
import { AspectRatio } from '@/components/ui/aspect-ratio';

interface ShaderCardProps {
  shader: MinecraftShader;
  onViewDetails: (shader: MinecraftShader) => void;
}

const performanceColors = {
  low: 'bg-tag-green text-tag-green-text',
  medium: 'bg-tag-orange text-tag-orange-text',
  high: 'bg-destructive/10 text-destructive'
};

const performanceLabels = {
  low: 'Light',
  medium: 'Moderate',
  high: 'Heavy'
};

const gpuTierLabels = {
  'integrated': 'Integrated GPU',
  'entry': 'Entry GPU',
  'mid-range': 'Mid-Range GPU',
  'high-end': 'High-End GPU'
};

export const ShaderCard = ({ shader, onViewDetails }: ShaderCardProps) => {
  const [imageError, setImageError] = useState(false);

  return (
    <Card className="group hover-lift block-shadow border-0 bg-card overflow-hidden transition-all duration-300">
      <div className="relative overflow-hidden">
        <AspectRatio ratio={16 / 9}>
          {!imageError ? (
            <img 
              src={shader.previewImageUrl} 
              alt={shader.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <span className="text-4xl">🌅</span>
            </div>
          )}
        </AspectRatio>
        
        {/* Overlay badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          {shader.featured && (
            <Badge className="bg-accent text-accent-foreground">
              <Star className="w-3 h-3 mr-1 fill-current" />
              Featured
            </Badge>
          )}
        </div>
        
        <div className="absolute top-3 right-3">
          <Badge className={performanceColors[shader.performanceLevel]}>
            <Gauge className="w-3 h-3 mr-1" />
            {performanceLabels[shader.performanceLevel]}
          </Badge>
        </div>

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
          <Button 
            size="sm" 
            variant="secondary"
            className="rounded-block"
            onClick={() => onViewDetails(shader)}
          >
            <Eye className="w-4 h-4 mr-1" />
            Preview
          </Button>
        </div>
      </div>

      <CardContent className="p-4 space-y-3">
        <div>
          <h3 className="font-bold text-lg mb-1">{shader.name}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {shader.description}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Cpu className="w-3.5 h-3.5" />
          <span>{gpuTierLabels[shader.recommendedGpuTier]}</span>
        </div>

        <div className="flex flex-wrap gap-1">
          {shader.features.slice(0, 3).map((feature, i) => (
            <Badge key={i} variant="secondary" className="text-xs bg-muted">
              {feature}
            </Badge>
          ))}
          {shader.features.length > 3 && (
            <Badge variant="secondary" className="text-xs bg-muted">
              +{shader.features.length - 3}
            </Badge>
          )}
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline"
            className="flex-1 rounded-block"
            onClick={() => onViewDetails(shader)}
          >
            <Eye className="w-4 h-4 mr-1" />
            Details
          </Button>
          <Button 
            className="flex-1 rounded-block"
            onClick={() => window.open(shader.downloadUrl, '_blank')}
          >
            <Download className="w-4 h-4 mr-1" />
            Download
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
