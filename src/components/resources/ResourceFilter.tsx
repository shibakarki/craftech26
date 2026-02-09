import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Filter, X, SlidersHorizontal } from 'lucide-react';
import { ResourceCategory, PerformanceFilter, MinecraftVersionFilter } from '@/types/minecraft-resources';
import { availableMinecraftVersions, modCategories } from '@/data/minecraft-resources';

interface ResourceFilterProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  category: ResourceCategory;
  onCategoryChange: (category: ResourceCategory) => void;
  modCategory: string;
  onModCategoryChange: (category: string) => void;
  performance: PerformanceFilter;
  onPerformanceChange: (performance: PerformanceFilter) => void;
  mcVersion: MinecraftVersionFilter;
  onMcVersionChange: (version: MinecraftVersionFilter) => void;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
}

const resourceCategories: { id: ResourceCategory; label: string }[] = [
  { id: 'all', label: 'All Resources' },
  { id: 'mods', label: 'Mods' },
  { id: 'shaders', label: 'Shaders' },
  { id: 'modpacks', label: 'Modpacks' }
];

const performanceLevels: { id: PerformanceFilter; label: string }[] = [
  { id: 'all', label: 'Any Performance' },
  { id: 'low', label: 'Low Impact' },
  { id: 'medium', label: 'Medium Impact' },
  { id: 'high', label: 'High Impact' }
];

export const ResourceFilter = ({
  searchQuery,
  onSearchChange,
  category,
  onCategoryChange,
  modCategory,
  onModCategoryChange,
  performance,
  onPerformanceChange,
  mcVersion,
  onMcVersionChange,
  showAdvanced,
  onToggleAdvanced
}: ResourceFilterProps) => {
  const hasFilters = searchQuery || category !== 'all' || modCategory !== 'all' || performance !== 'all' || mcVersion !== 'all';

  const clearFilters = () => {
    onSearchChange('');
    onCategoryChange('all');
    onModCategoryChange('all');
    onPerformanceChange('all');
    onMcVersionChange('all');
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
        <Input
          placeholder="Search mods, shaders, tools..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-12 h-12 text-base rounded-block bg-card border-border"
        />
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {resourceCategories.map(cat => (
          <Button
            key={cat.id}
            variant={category === cat.id ? 'default' : 'outline'}
            size="sm"
            className="rounded-block"
            onClick={() => onCategoryChange(cat.id)}
          >
            {cat.label}
          </Button>
        ))}
        
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto rounded-block"
          onClick={onToggleAdvanced}
        >
          <SlidersHorizontal className="w-4 h-4 mr-2" />
          Filters
          {hasFilters && (
            <Badge variant="secondary" className="ml-2 bg-accent text-accent-foreground">
              {[searchQuery, category !== 'all', modCategory !== 'all', performance !== 'all', mcVersion !== 'all'].filter(Boolean).length}
            </Badge>
          )}
        </Button>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="bg-muted/30 rounded-block p-4 space-y-4 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Mod Category Filter */}
            {(category === 'all' || category === 'mods') && (
              <div>
                <label className="text-sm font-medium mb-2 block">Mod Type</label>
                <Select value={modCategory} onValueChange={onModCategoryChange}>
                  <SelectTrigger className="rounded-block">
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    {modCategories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Performance Filter (for shaders) */}
            {(category === 'all' || category === 'shaders') && (
              <div>
                <label className="text-sm font-medium mb-2 block">Performance</label>
                <Select value={performance} onValueChange={(v) => onPerformanceChange(v as PerformanceFilter)}>
                  <SelectTrigger className="rounded-block">
                    <SelectValue placeholder="Any performance" />
                  </SelectTrigger>
                  <SelectContent>
                    {performanceLevels.map(level => (
                      <SelectItem key={level.id} value={level.id}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Minecraft Version Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Minecraft Version</label>
              <Select value={mcVersion} onValueChange={onMcVersionChange}>
                <SelectTrigger className="rounded-block">
                  <SelectValue placeholder="All versions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Versions</SelectItem>
                  {availableMinecraftVersions.map(version => (
                    <SelectItem key={version} value={version}>
                      {version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4 mr-1" />
              Clear All Filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
