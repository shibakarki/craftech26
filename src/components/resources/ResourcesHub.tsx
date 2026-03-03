import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Package, Palette, ArrowRight, Box } from 'lucide-react';
import { minecraftMods, minecraftShaders, minecraftModpacks } from '@/data/minecraft-resources';
import { MinecraftMod, MinecraftShader, MinecraftModpack, ResourceCategory, PerformanceFilter } from '@/types/minecraft-resources';
import { ModCard } from './ModCard';
import { ShaderCard } from './ShaderCard';
import { ModpackCard } from './ModpackCard';
import { EditorPicksSection } from './EditorPicksSection';
import { ResourceFilter } from './ResourceFilter';
import { ResourceDetailModal } from './ResourceDetailModal';

export const ResourcesHub = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('all');
  const [modCategory, setModCategory] = useState('all');
  const [performance, setPerformance] = useState<PerformanceFilter>('all');
  const [mcVersion, setMcVersion] = useState<string>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [selectedResource, setSelectedResource] = useState<MinecraftMod | MinecraftShader | MinecraftModpack | null>(null);
  const [modalType, setModalType] = useState<'mod' | 'shader' | 'modpack' | null>(null);

  const filteredMods = useMemo(() => {
    return minecraftMods.filter(mod => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!mod.name.toLowerCase().includes(query) && !mod.description.toLowerCase().includes(query) && !mod.tags.some(t => t.toLowerCase().includes(query))) return false;
      }
      if (modCategory !== 'all' && mod.category !== modCategory) return false;
      if (mcVersion !== 'all' && !mod.minecraftVersions.includes(mcVersion)) return false;
      return true;
    });
  }, [searchQuery, modCategory, mcVersion]);

  const filteredShaders = useMemo(() => {
    return minecraftShaders.filter(shader => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!shader.name.toLowerCase().includes(query) && !shader.description.toLowerCase().includes(query) && !shader.features.some(f => f.toLowerCase().includes(query))) return false;
      }
      if (performance !== 'all' && shader.performanceLevel !== performance) return false;
      return true;
    });
  }, [searchQuery, performance]);

  const filteredModpacks = useMemo(() => {
    return minecraftModpacks.filter(modpack => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!modpack.name.toLowerCase().includes(query) && !modpack.description.toLowerCase().includes(query) && !modpack.tags.some(t => t.toLowerCase().includes(query))) return false;
      }
      if (mcVersion !== 'all' && !modpack.minecraftVersions.includes(mcVersion)) return false;
      return true;
    });
  }, [searchQuery, mcVersion]);

  const handleViewMod = (mod: MinecraftMod) => {
    setSelectedResource(mod);
    setModalType('mod');
  };

  const handleViewShader = (shader: MinecraftShader) => {
    setSelectedResource(shader);
    setModalType('shader');
  };

  const handleViewModpack = (modpack: MinecraftModpack) => {
    setSelectedResource(modpack);
    setModalType('modpack');
  };

  const handleCloseModal = () => {
    setSelectedResource(null);
    setModalType(null);
  };

  const showMods = category === 'all' || category === 'mods';
  const showShaders = category === 'all' || category === 'shaders';
  const showModpacks = category === 'all' || category === 'modpacks';

  return (
    <div className="space-y-12">
      <section>
        <ResourceFilter
          searchQuery={searchQuery} onSearchChange={setSearchQuery}
          category={category} onCategoryChange={setCategory}
          modCategory={modCategory} onModCategoryChange={setModCategory}
          performance={performance} onPerformanceChange={setPerformance}
          mcVersion={mcVersion} onMcVersionChange={setMcVersion}
          showAdvanced={showAdvanced} onToggleAdvanced={() => setShowAdvanced(!showAdvanced)}
        />
      </section>

      {category === 'all' && !searchQuery && (
        <EditorPicksSection onViewMod={handleViewMod} onViewShader={handleViewShader} />
      )}

      {/* Popular Mods */}
      {showMods && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Package className="w-7 h-7 text-primary" />
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">
                  {category === 'all' ? 'Popular Mods' : 'Minecraft Mods'}
                </h2>
                <p className="text-sm text-muted-foreground">{filteredMods.length} mods available</p>
              </div>
            </div>
            {category === 'all' && filteredMods.length > 4 && (
              <Button variant="ghost" className="rounded-block" onClick={() => setCategory('mods')}>
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 4k:grid-cols-6 gap-4 md:gap-6">
            {(category === 'all' ? filteredMods.slice(0, 4) : filteredMods).map(mod => (
              <ModCard key={mod.id} mod={mod} onViewDetails={handleViewMod} />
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

      {/* Shaders */}
      {showShaders && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Palette className="w-7 h-7 text-accent" />
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">
                  {category === 'all' ? 'Best Shaders' : 'Shader Packs'}
                </h2>
                <p className="text-sm text-muted-foreground">{filteredShaders.length} shaders available</p>
              </div>
            </div>
            {category === 'all' && filteredShaders.length > 4 && (
              <Button variant="ghost" className="rounded-block" onClick={() => setCategory('shaders')}>
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 4k:grid-cols-6 gap-4 md:gap-6">
            {(category === 'all' ? filteredShaders.slice(0, 4) : filteredShaders).map(shader => (
              <ShaderCard key={shader.id} shader={shader} onViewDetails={handleViewShader} />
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

      {/* Modpacks */}
      {showModpacks && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Box className="w-7 h-7 text-amber-500" />
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">
                  {category === 'all' ? 'Curated Modpacks' : 'Modpacks'}
                </h2>
                <p className="text-sm text-muted-foreground">{filteredModpacks.length} modpacks available</p>
              </div>
            </div>
            {category === 'all' && filteredModpacks.length > 3 && (
              <Button variant="ghost" className="rounded-block" onClick={() => setCategory('modpacks')}>
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 gap-4 md:gap-6">
            {(category === 'all' ? filteredModpacks.slice(0, 3) : filteredModpacks).map(modpack => (
              <ModpackCard key={modpack.id} modpack={modpack} onViewDetails={handleViewModpack} />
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

      <ResourceDetailModal
        resource={selectedResource}
        type={modalType}
        open={!!modalType}
        onClose={handleCloseModal}
        onViewMod={handleViewMod}
      />
    </div>
  );
};
