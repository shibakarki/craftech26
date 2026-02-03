import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Award, Hammer, Sword, Video, ArrowRight } from 'lucide-react';
import { editorPicks, minecraftMods, minecraftShaders } from '@/data/minecraft-resources';
import { MinecraftMod, MinecraftShader } from '@/types/minecraft-resources';

interface EditorPicksSectionProps {
  onViewMod: (mod: MinecraftMod) => void;
  onViewShader: (shader: MinecraftShader) => void;
}

const categoryConfig = {
  builders: {
    icon: Hammer,
    label: 'For Builders',
    color: 'bg-tag-green text-tag-green-text'
  },
  hardcore: {
    icon: Sword,
    label: 'For Hardcore Players',
    color: 'bg-tag-purple text-tag-purple-text'
  },
  'content-creators': {
    icon: Video,
    label: 'For Content Creators',
    color: 'bg-tag-orange text-tag-orange-text'
  }
};

export const EditorPicksSection = ({ onViewMod, onViewShader }: EditorPicksSectionProps) => {
  const categories = ['builders', 'hardcore', 'content-creators'] as const;

  const getResource = (resourceId: string, resourceType: 'mod' | 'shader') => {
    if (resourceType === 'mod') {
      return minecraftMods.find(m => m.id === resourceId);
    }
    return minecraftShaders.find(s => s.id === resourceId);
  };

  return (
    <section className="py-12">
      <div className="flex items-center gap-3 mb-8">
        <Award className="w-8 h-8 text-accent" />
        <div>
          <h2 className="text-3xl font-bold font-minecraft text-primary">
            Editor's Picks
          </h2>
          <p className="text-muted-foreground">Hand-picked recommendations for every playstyle</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {categories.map(category => {
          const config = categoryConfig[category];
          const CategoryIcon = config.icon;
          const picks = editorPicks.filter(p => p.category === category);

          return (
            <Card key={category} className="block-shadow border-0 overflow-hidden">
              <div className="bg-gradient-to-r from-primary/10 to-accent/5 p-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <CategoryIcon className="w-5 h-5 text-primary" />
                  <h3 className="font-bold text-lg">{config.label}</h3>
                </div>
              </div>
              <CardContent className="p-4 space-y-3">
                {picks.map(pick => {
                  const resource = getResource(pick.resourceId, pick.resourceType);
                  if (!resource) return null;

                  return (
                    <div 
                      key={pick.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer group"
                      onClick={() => {
                        if (pick.resourceType === 'mod') {
                          onViewMod(resource as MinecraftMod);
                        } else {
                          onViewShader(resource as MinecraftShader);
                        }
                      }}
                    >
                      {'thumbnailUrl' in resource && resource.thumbnailUrl ? (
                        <img 
                          src={resource.thumbnailUrl}
                          alt={resource.name}
                          className="w-10 h-10 rounded-lg object-cover pixelated bg-muted flex-shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span>{pick.resourceType === 'mod' ? '🔧' : '🌅'}</span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm truncate">{resource.name}</span>
                          <Badge variant="secondary" className="text-xs capitalize">
                            {pick.resourceType}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {pick.reason}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
};
