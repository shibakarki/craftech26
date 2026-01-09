import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Package, AlertCircle, Loader2, Download, ChevronDown, ChevronUp } from 'lucide-react';
import { useSchematicParser, MaterialItem } from '@/hooks/useSchematicParser';

interface MaterialListProps {
  schematicUrl: string | null | undefined;
  buildTitle?: string;
  buildId?: string;
}

// Get Minecraft block texture URL - InventivetalentDev block textures (primary)
const getBlockTextureUrl = (blockId: string): string => {
  const cleanId = blockId.replace('minecraft:', '').split('[')[0].toLowerCase();
  return `https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/${cleanId}.png`;
};

// Fallback to item textures (for items like torches, doors, etc.)
const getItemTextureUrl = (blockId: string): string => {
  const cleanId = blockId.replace('minecraft:', '').split('[')[0].toLowerCase();
  return `https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/${cleanId}.png`;
};

// Third fallback - special handling for common blocks with different texture names
const getAlternateTextureUrl = (blockId: string): string => {
  const cleanId = blockId.replace('minecraft:', '').split('[')[0].toLowerCase();
  
  // Map common blocks to their actual texture file names
  const textureMap: Record<string, string> = {
    'grass_block': 'grass_block_top',
    'dirt_path': 'dirt_path_top',
    'farmland': 'farmland_moist',
    'redstone_wire': 'redstone_dust_line0',
    'water': 'water_still',
    'lava': 'lava_still',
    'fire': 'fire_0',
    'soul_fire': 'soul_fire_0',
    'nether_portal': 'nether_portal',
    'end_portal': 'end_portal',
    'wheat': 'wheat_stage7',
    'carrots': 'carrots_stage3',
    'potatoes': 'potatoes_stage3',
    'beetroots': 'beetroots_stage3',
    'pumpkin_stem': 'pumpkin_stem',
    'melon_stem': 'melon_stem',
    'torch': 'torch',
    'wall_torch': 'torch',
    'soul_torch': 'soul_torch',
    'soul_wall_torch': 'soul_torch',
    'redstone_torch': 'redstone_torch',
    'redstone_wall_torch': 'redstone_torch',
  };
  
  const mappedId = textureMap[cleanId] || cleanId;
  return `https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/${mappedId}.png`;
};

// Format large numbers with commas
const formatQuantity = (num: number): string => {
  return num.toLocaleString();
};

// Calculate stacks and remaining items
const getStackInfo = (quantity: number, stackSize: number = 64): string => {
  const stacks = Math.floor(quantity / stackSize);
  const remaining = quantity % stackSize;
  
  if (stacks === 0) return `${quantity}`;
  if (remaining === 0) return `${stacks} stack${stacks > 1 ? 's' : ''}`;
  return `${stacks} stack${stacks > 1 ? 's' : ''} + ${remaining}`;
};

const MaterialList = ({ schematicUrl, buildTitle, buildId }: MaterialListProps) => {
  const { materials, error, isLoading } = useSchematicParser(schematicUrl, buildId);
  const [searchTerm, setSearchTerm] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);
  const [imgErrors, setImgErrors] = useState<Record<string, number>>({}); // 0 = primary, 1 = fallback1, 2 = fallback2, 3 = failed

  // Filter materials based on search
  const filteredMaterials = useMemo(() => {
    if (!searchTerm.trim()) return materials;
    const term = searchTerm.toLowerCase();
    return materials.filter(
      item =>
        item.displayName.toLowerCase().includes(term) ||
        item.blockId.toLowerCase().includes(term)
    );
  }, [materials, searchTerm]);

  // Calculate totals
  const totalBlocks = useMemo(() => {
    return materials.reduce((sum, item) => sum + item.quantity, 0);
  }, [materials]);

  // Export materials as CSV
  const exportCSV = () => {
    const headers = ['Block Name', 'Block ID', 'Quantity', 'Stacks'];
    const rows = materials.map(item => [
      item.displayName,
      item.blockId,
      item.quantity.toString(),
      getStackInfo(item.quantity),
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${buildTitle || 'schematic'}-materials.csv`;
    a.click();
    
    URL.revokeObjectURL(url);
  };

  const handleImageError = (blockId: string) => {
    setImgErrors(prev => {
      const currentLevel = prev[blockId] || 0;
      return { ...prev, [blockId]: currentLevel + 1 };
    });
  };

  const getIconSrc = (blockId: string): string | null => {
    const errorLevel = imgErrors[blockId] || 0;
    if (errorLevel === 0) return getBlockTextureUrl(blockId);
    if (errorLevel === 1) return getItemTextureUrl(blockId);
    if (errorLevel === 2) return getAlternateTextureUrl(blockId);
    return null; // Show fallback letter
  };

  // No schematic uploaded
  if (!schematicUrl) {
    return null;
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-muted/50 rounded-lg sm:rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading materials...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-muted/50 rounded-lg sm:rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-3 text-destructive">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium">Unable to parse schematic</p>
            <p className="text-xs text-muted-foreground mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // No materials found
  if (materials.length === 0) {
    return (
      <div className="bg-muted/50 rounded-lg sm:rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Package className="w-5 h-5" />
          <span className="text-sm">No materials found in schematic</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-muted/50 rounded-lg sm:rounded-xl p-3 sm:p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 hover:text-primary transition-colors"
        >
          <Package className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
          <h3 className="text-sm sm:text-base font-semibold">Required Materials</h3>
          <Badge variant="secondary" className="text-xs ml-1">
            {materials.length} types
          </Badge>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={exportCSV}
          className="text-xs h-7 sm:h-8"
        >
          <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
          <span className="hidden xs:inline">Export</span> CSV
        </Button>
      </div>

      {isExpanded && (
        <>
          {/* Stats bar */}
          <div className="flex flex-wrap gap-2 sm:gap-4 mb-3 text-xs sm:text-sm text-muted-foreground">
            <span>Total blocks: <strong className="text-foreground">{formatQuantity(totalBlocks)}</strong></span>
            <span>Unique types: <strong className="text-foreground">{materials.length}</strong></span>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search materials..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-8 h-8 sm:h-9 text-sm"
            />
          </div>

          {/* Materials list */}
          <ScrollArea className="h-[300px] sm:h-[400px] pr-2">
            <div className="space-y-1">
              {filteredMaterials.map((item, index) => {
                const iconSrc = getIconSrc(item.blockId);
                
                return (
                  <div
                    key={item.blockId}
                    className="flex items-center gap-2 sm:gap-3 p-2 rounded-lg hover:bg-background/50 transition-colors"
                  >
                    {/* Rank */}
                    <span className="w-6 sm:w-8 text-xs text-muted-foreground text-center flex-shrink-0">
                      #{index + 1}
                    </span>
                    
                    {/* Block icon */}
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-muted rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {iconSrc ? (
                        <img
                          src={iconSrc}
                          alt={item.displayName}
                          className="w-7 h-7 sm:w-9 sm:h-9 object-contain"
                          style={{ imageRendering: 'auto' }}
                          onError={() => handleImageError(item.blockId)}
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-primary/20 rounded flex items-center justify-center">
                          <span className="text-[10px] sm:text-xs font-bold text-primary">
                            {item.displayName.charAt(0)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Block name */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium truncate">
                        {item.displayName}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                        {item.blockId}
                      </p>
                    </div>

                    {/* Quantity */}
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs sm:text-sm font-bold">
                        {formatQuantity(item.quantity)}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        {getStackInfo(item.quantity)}
                      </p>
                    </div>
                  </div>
                );
              })}

              {filteredMaterials.length === 0 && searchTerm && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No materials match "{searchTerm}"
                </div>
              )}
            </div>
          </ScrollArea>
        </>
      )}
    </div>
  );
};

export default MaterialList;
