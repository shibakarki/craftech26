import { useState, useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, Palette, Sparkles, TrendingUp, ArrowRight, Box } from 'lucide-react';
import { minecraftMods, minecraftShaders, minecraftModpacks } from '@/data/minecraft-resources';
import { MinecraftMod, MinecraftShader, MinecraftModpack, ResourceCategory, PerformanceFilter } from '@/types/minecraft-resources';
import { ModCard } from './ModCard';
import { ShaderCard } from './ShaderCard';
import { ModpackCard } from './ModpackCard';
import { EditorPicksSection } from './EditorPicksSection';
import { ResourceFilter } from './ResourceFilter';
import { ResourceDetailModal } from './ResourceDetailModal';

export const ResourcesHub = () => {
  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('all');
  const [modCategory, setModCategory] = useState('all');
  const [performance, setPerformance] = useState<PerformanceFilter>('all');
  const [mcVersion, setMcVersion] = useState<string>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Modal state
  const [selectedMod, setSelectedMod] = useState<MinecraftMod | null>(null);
  const [selectedShader, setSelectedShader] = useState<MinecraftShader | null>(null);
  const [modalType, setModalType] = useState<'mod' | 'shader' | null>(null);

  // Filtered mods
  const filteredMods = useMemo(() => {
    return minecraftMods.filter(mod => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = mod.name.toLowerCase().includes(query);
        const matchesDesc = mod.description.toLowerCase().includes(query);
        const matchesTags = mod.tags.some(t => t.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesTags) return false;
      }

      // Category filter
      if (modCategory !== 'all' && mod.category !== modCategory) return false;

      // Version filter
      if (mcVersion !== 'all' && !mod.minecraftVersions.includes(mcVersion)) return false;

      return true;
    });
  }, [searchQuery, modCategory, mcVersion]);

  // Filtered shaders
  const filteredShaders = useMemo(() => {
    return minecraftShaders.filter(shader => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = shader.name.toLowerCase().includes(query);
        const matchesDesc = shader.description.toLowerCase().includes(query);
        const matchesFeatures = shader.features.some(f => f.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesFeatures) return false;
      }

      // Performance filter
      if (performance !== 'all' && shader.performanceLevel !== performance) return false;

      return true;
    });
  }, [searchQuery, performance]);

  const handleViewMod = (mod: MinecraftMod) => {
    setSelectedMod(mod);
    setSelectedShader(null);
    setModalType('mod');
  };

  const handleViewShader = (shader: MinecraftShader) => {
    setSelectedShader(shader);
    setSelectedMod(null);
    setModalType('shader');
  };

  const handleCloseModal = () => {
    setSelectedMod(null);
    setSelectedShader(null);
    setModalType(null);
  };

  // Filtered modpacks
  const filteredModpacks = useMemo(() => {
    return minecraftModpacks.filter(modpack => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = modpack.name.toLowerCase().includes(query);
        const matchesDesc = modpack.description.toLowerCase().includes(query);
        const matchesTags = modpack.tags.some(t => t.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesTags) return false;
      }

      // Version filter
      if (mcVersion !== 'all' && !modpack.minecraftVersions.includes(mcVersion)) return false;

      return true;
    });
  }, [searchQuery, mcVersion]);

  const featuredMods = filteredMods.filter(m => m.featured);
  const featuredShaders = filteredShaders.filter(s => s.featured);
  const featuredModpacks = filteredModpacks.filter(m => m.featured);

  const showMods = category === 'all' || category === 'mods';
  const showShaders = category === 'all' || category === 'shaders';
  const showModpacks = category === 'all' || category === 'modpacks';

  return (
    <div className="space-y-12">
      {/* Filter Section */}
      <section>
        <ResourceFilter
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          category={category}
          onCategoryChange={setCategory}
          modCategory={modCategory}
          onModCategoryChange={setModCategory}
          performance={performance}
          onPerformanceChange={setPerformance}
          mcVersion={mcVersion}
          onMcVersionChange={setMcVersion}
          showAdvanced={showAdvanced}
          onToggleAdvanced={() => setShowAdvanced(!showAdvanced)}
        />
      </section>

      {/* Editor's Picks (only on 'all' view without search) */}
      {category === 'all' && !searchQuery && (
        <EditorPicksSection
          onViewMod={handleViewMod}
          onViewShader={handleViewShader}
        />
      )}

      {/* Popular Mods Section */}
      {showMods && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Package className="w-7 h-7 text-primary" />
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">
                  {category === 'all' ? 'Popular Mods' : 'Minecraft Mods'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {filteredMods.length} mods available
                </p>
              </div>
            </div>
            {category === 'all' && filteredMods.length > 4 && (
              <Button 
                variant="ghost" 
                className="rounded-block"
                onClick={() => setCategory('mods')}
              >
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {(category === 'all' ? filteredMods.slice(0, 4) : filteredMods).map(mod => (
              <ModCard 
                key={mod.id} 
                mod={mod} 
                onViewDetails={handleViewMod}
              />
            ))}
          </div>

          {filteredMods.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No mods found matching your filters</p>
            </div>
          )}
        </section>
      )}

      {/* Best Shaders Section */}
      {showShaders && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Palette className="w-7 h-7 text-accent" />
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">
                  {category === 'all' ? 'Best Shaders' : 'Shader Packs'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {filteredShaders.length} shaders available
                </p>
              </div>
            </div>
            {category === 'all' && filteredShaders.length > 4 && (
              <Button 
                variant="ghost" 
                className="rounded-block"
                onClick={() => setCategory('shaders')}
              >
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {(category === 'all' ? filteredShaders.slice(0, 4) : filteredShaders).map(shader => (
              <ShaderCard 
                key={shader.id} 
                shader={shader} 
                onViewDetails={handleViewShader}
              />
            ))}
          </div>

          {filteredShaders.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Palette className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No shaders found matching your filters</p>
            </div>
          )}
        </section>
      )}

      {/* Modpacks Section */}
      {showModpacks && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Box className="w-7 h-7 text-amber-500" />
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">
                  {category === 'all' ? 'Curated Modpacks' : 'Modpacks'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {filteredModpacks.length} modpacks available
                </p>
              </div>
            </div>
            {category === 'all' && filteredModpacks.length > 3 && (
              <Button 
                variant="ghost" 
                className="rounded-block"
                onClick={() => setCategory('modpacks')}
              >
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(category === 'all' ? filteredModpacks.slice(0, 3) : filteredModpacks).map(modpack => (
              <ModpackCard 
                key={modpack.id} 
                modpack={modpack} 
              />
            ))}
          </div>

          {filteredModpacks.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Box className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No modpacks found matching your filters</p>
            </div>
          )}
        </section>
      )}

      {/* Resource Detail Modal */}
      <ResourceDetailModal
        resource={selectedMod || selectedShader}
        type={modalType}
        open={!!modalType}
        onClose={handleCloseModal}
      />
    </div>
  );
};
