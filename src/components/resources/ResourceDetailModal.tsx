import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, ExternalLink, Star, CheckCircle2, Cpu, Gauge } from 'lucide-react';
import { MinecraftMod, MinecraftShader } from '@/types/minecraft-resources';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { useState } from 'react';

interface ResourceDetailModalProps {
  resource: MinecraftMod | MinecraftShader | null;
  type: 'mod' | 'shader' | null;
  open: boolean;
  onClose: () => void;
}

const performanceColors = {
  low: 'bg-tag-green text-tag-green-text',
  medium: 'bg-tag-orange text-tag-orange-text',
  high: 'bg-destructive/10 text-destructive'
};

const gpuTierLabels = {
  'integrated': 'Integrated GPU (Intel HD, AMD Vega)',
  'entry': 'Entry-Level GPU (GTX 1050, RX 560)',
  'mid-range': 'Mid-Range GPU (RTX 3060, RX 6600)',
  'high-end': 'High-End GPU (RTX 4070+, RX 7800+)'
};

const categoryIcons = {
  building: '🏗️',
  utility: '🔧',
  performance: '⚡',
  visual: '✨'
};

export const ResourceDetailModal = ({ resource, type, open, onClose }: ResourceDetailModalProps) => {
  const [imageError, setImageError] = useState(false);

  if (!resource || !type) return null;

  const isMod = type === 'mod';
  const mod = resource as MinecraftMod;
  const shader = resource as MinecraftShader;

  const installSteps = isMod ? [
    `Download from ${mod.downloadUrl.includes('modrinth') ? 'Modrinth' : 'the official site'}`,
    'Place the .jar file in your .minecraft/mods folder',
    mod.name.toLowerCase().includes('litematica') || mod.name.toLowerCase().includes('minihud') || mod.name.toLowerCase().includes('tweakeroo') || mod.name.toLowerCase().includes('itemscroller')
      ? 'Also install MaLiLib (required dependency)'
      : 'Install any required dependencies listed on the download page',
    'Launch Minecraft with Fabric/Forge',
    'Configure in-game via Mod Menu or keybinds'
  ] : [
    'Install Iris Shaders mod (Fabric) or OptiFine',
    `Download ${shader.name} from the official source`,
    'Place the shader pack in .minecraft/shaderpacks folder',
    'Open Minecraft → Options → Video Settings → Shader Packs',
    'Select the shader and apply'
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-4">
            {isMod && mod.thumbnailUrl ? (
              <img 
                src={mod.thumbnailUrl}
                alt={mod.name}
                className="w-16 h-16 rounded-lg object-cover pixelated bg-muted"
              />
            ) : isMod ? (
              <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-3xl">{categoryIcons[mod.category]}</span>
              </div>
            ) : null}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-2xl font-minecraft">
                  {resource.name}
                </DialogTitle>
                {(isMod ? mod.featured : shader.featured) && (
                  <Star className="w-5 h-5 text-accent fill-accent" />
                )}
              </div>
              <DialogDescription className="mt-1">
                {resource.description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Shader Preview */}
        {!isMod && !imageError && (
          <div className="rounded-lg overflow-hidden">
            <AspectRatio ratio={16 / 9}>
              <img 
                src={shader.previewImageUrl}
                alt={shader.name}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            </AspectRatio>
          </div>
        )}

        <div className="space-y-6">
          {/* Quick Info */}
          <div className="flex flex-wrap gap-2">
            {isMod ? (
              <>
                {mod.modLoaders.map(loader => (
                  <Badge key={loader} variant="secondary" className="capitalize">
                    {loader}
                  </Badge>
                ))}
                <Badge variant="secondary" className="capitalize">
                  {mod.category}
                </Badge>
                {mod.tags.slice(0, 3).map(tag => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </>
            ) : (
              <>
                <Badge className={performanceColors[shader.performanceLevel]}>
                  <Gauge className="w-3 h-3 mr-1" />
                  {shader.performanceLevel === 'low' ? 'Light' : shader.performanceLevel === 'medium' ? 'Moderate' : 'Heavy'} Impact
                </Badge>
                {shader.features.map((feature, i) => (
                  <Badge key={i} variant="secondary">
                    {feature}
                  </Badge>
                ))}
              </>
            )}
          </div>

          {/* Compatibility */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
            <h4 className="font-bold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" />
              Compatibility
            </h4>
            {isMod ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  <strong>Supported Versions:</strong> {mod.minecraftVersions.join(', ')}
                </p>
                <p className="text-sm text-muted-foreground">
                  <strong>Mod Loaders:</strong> {mod.modLoaders.map(l => l.charAt(0).toUpperCase() + l.slice(1)).join(', ')}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  <strong>Recommended GPU:</strong> {gpuTierLabels[shader.recommendedGpuTier]}
                </p>
                <p className="text-sm text-muted-foreground">
                  <strong>Shader Loader:</strong> Iris Shaders (Fabric) or OptiFine
                </p>
              </div>
            )}
          </div>

          {/* Installation Steps */}
          <div className="space-y-3">
            <h4 className="font-bold">Installation Steps</h4>
            <ol className="space-y-2">
              {installSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Download Button */}
          <div className="flex gap-3 pt-2">
            <Button 
              size="lg" 
              className="flex-1 rounded-block"
              onClick={() => window.open(isMod ? mod.downloadUrl : shader.downloadUrl, '_blank')}
            >
              <Download className="w-5 h-5 mr-2" />
              Download {isMod ? 'Mod' : 'Shader'}
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              className="rounded-block"
              onClick={() => window.open(isMod ? mod.downloadUrl : shader.downloadUrl, '_blank')}
            >
              <ExternalLink className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
