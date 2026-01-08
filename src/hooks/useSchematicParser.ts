import { useState, useEffect, useCallback } from 'react';
import * as nbt from 'prismarine-nbt';
import pako from 'pako';
import { Buffer } from 'buffer';
import { supabase } from '@/integrations/supabase/client';

export interface MaterialItem {
  blockId: string;
  displayName: string;
  quantity: number;
}

interface ParseResult {
  materials: MaterialItem[];
  error: string | null;
  isLoading: boolean;
}

// Convert block ID to display name
const formatBlockName = (blockId: string): string => {
  // Remove minecraft: prefix and convert to title case
  const name = blockId.replace('minecraft:', '').replace(/_/g, ' ');
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Parse .litematic format
const parseLitematic = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    const uint8 = new Uint8Array(buffer);
    let data: Uint8Array;

    // Most .litematic files are gzipped NBT, but some may be uncompressed.
    try {
      data = pako.ungzip(uint8);
    } catch {
      data = uint8;
    }

    const { parsed } = await nbt.parse(Buffer.from(data));

    const materials: Record<string, number> = {};
    const nbtData = parsed.value as any;
    const regions = nbtData?.Regions?.value;
    
    if (!regions || typeof regions !== 'object') {
      throw new Error('Invalid litematic format: no regions found');
    }
    
    // Iterate through each region
    for (const regionName of Object.keys(regions)) {
      const region = regions[regionName]?.value;
      if (!region) continue;
      
      const palette = region.BlockStatePalette?.value?.value as any[];
      const blockStates = region.BlockStates?.value as bigint[] | number[];
      const size = region.Size?.value;
      
      if (!palette || !blockStates || !size) continue;
      
      const sizeX = Math.abs(size.x?.value || 0);
      const sizeY = Math.abs(size.y?.value || 0);
      const sizeZ = Math.abs(size.z?.value || 0);
      const totalBlocks = sizeX * sizeY * sizeZ;
      
      // Calculate bits per block
      const bitsPerBlock = Math.max(2, Math.ceil(Math.log2(palette.length)));
      const blocksPerLong = Math.floor(64 / bitsPerBlock);
      const mask = (1n << BigInt(bitsPerBlock)) - 1n;
      
      // Count blocks
      for (let i = 0; i < totalBlocks; i++) {
        const longIndex = Math.floor(i / blocksPerLong);
        const bitOffset = (i % blocksPerLong) * bitsPerBlock;
        
        if (longIndex >= blockStates.length) break;
        
        const longVal = BigInt(blockStates[longIndex].toString());
        const paletteIndex = Number((longVal >> BigInt(bitOffset)) & mask);
        
        if (paletteIndex < palette.length) {
          const block = palette[paletteIndex];
          const blockName = block?.Name?.value || 'unknown';
          
          // Skip air blocks
          if (blockName === 'minecraft:air' || blockName === 'air') continue;
          
          materials[blockName] = (materials[blockName] || 0) + 1;
        }
      }
    }
    
    return Object.entries(materials)
      .map(([blockId, quantity]) => ({
        blockId,
        displayName: formatBlockName(blockId),
        quantity,
      }))
      .sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing litematic:', error);
    throw new Error('Failed to parse litematic file');
  }
};

// Parse .schematic format (MCEdit)
const parseSchematic = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    const uint8 = new Uint8Array(buffer);
    let data: Uint8Array;
    
    // Try to decompress if gzipped
    try {
      data = pako.ungzip(uint8);
    } catch {
      data = uint8;
    }
    
    const { parsed } = await nbt.parse(data as any);
    const materials: Record<string, number> = {};
    
    const nbtData = parsed.value as any;
    const blocks = nbtData?.Blocks?.value as number[];
    
    if (!blocks || !Array.isArray(blocks)) {
      throw new Error('Invalid schematic format: no blocks found');
    }
    
    // Count blocks (old numeric IDs)
    for (let i = 0; i < blocks.length; i++) {
      const blockId = blocks[i];
      if (blockId === 0) continue; // Skip air
      
      const key = `block_${blockId}`;
      materials[key] = (materials[key] || 0) + 1;
    }
    
    return Object.entries(materials)
      .map(([blockId, quantity]) => ({
        blockId,
        displayName: blockId.replace('block_', 'Block #'),
        quantity,
      }))
      .sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing schematic:', error);
    throw new Error('Failed to parse schematic file');
  }
};

// Parse .schem format (Sponge/WorldEdit)
const parseSchem = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    const uint8 = new Uint8Array(buffer);
    let data: Uint8Array;
    
    // Try to decompress if gzipped
    try {
      data = pako.ungzip(uint8);
    } catch {
      data = uint8;
    }
    
    const { parsed } = await nbt.parse(data as any);
    const materials: Record<string, number> = {};
    
    const nbtData = parsed.value as any;
    // Try Sponge Schematic v2/v3 format
    const schematic = nbtData?.Schematic?.value || nbtData;
    const palette = schematic?.Palette?.value as Record<string, any>;
    const blockData = (schematic?.BlockData?.value || schematic?.Blocks?.value?.Data?.value) as number[];
    
    if (!palette || !blockData) {
      throw new Error('Invalid schem format: missing palette or block data');
    }
    
    // Create reverse palette (index -> block name)
    const reversePalette: Record<number, string> = {};
    for (const blockName of Object.keys(palette)) {
      const index = palette[blockName]?.value ?? palette[blockName];
      reversePalette[index] = blockName;
    }
    
    // Count blocks using varint decoding
    let i = 0;
    while (i < blockData.length) {
      let value = 0;
      let shift = 0;
      
      // Decode varint
      while (i < blockData.length) {
        const byte = blockData[i++];
        value |= (byte & 0x7F) << shift;
        if ((byte & 0x80) === 0) break;
        shift += 7;
      }
      
      const blockName = reversePalette[value];
      if (blockName && blockName !== 'minecraft:air' && blockName !== 'air') {
        // Remove block state properties for counting
        const cleanName = blockName.split('[')[0];
        materials[cleanName] = (materials[cleanName] || 0) + 1;
      }
    }
    
    return Object.entries(materials)
      .map(([blockId, quantity]) => ({
        blockId,
        displayName: formatBlockName(blockId),
        quantity,
      }))
      .sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing schem:', error);
    throw new Error('Failed to parse schem file');
  }
};

// Extract build ID from schematic URL (looks for UUID pattern in URL)
const extractBuildIdFromUrl = (url: string): string | null => {
  // Match UUID pattern in the URL
  const uuidMatch = url.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  return uuidMatch ? uuidMatch[1] : null;
};

export const useSchematicParser = (
  schematicUrl: string | null | undefined,
  buildId?: string
): ParseResult => {
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const parseSchematicFile = useCallback(async (url: string, explicitBuildId?: string) => {
    setIsLoading(true);
    setError(null);
    setMaterials([]);

    // Try to get build ID from explicit param or extract from URL
    const resolvedBuildId = explicitBuildId || extractBuildIdFromUrl(url);

    // First, check if we have cached materials
    if (resolvedBuildId) {
      const { data: cached } = await supabase
        .from('build_materials')
        .select('materials')
        .eq('build_id', resolvedBuildId)
        .maybeSingle();

      if (cached?.materials && Array.isArray(cached.materials) && cached.materials.length > 0) {
        setMaterials(cached.materials as unknown as MaterialItem[]);
        setIsLoading(false);
        return;
      }
    }

    try {
      // Fetch the schematic file
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch schematic file');
      }

      const buffer = await response.arrayBuffer();
      const fileName = url.toLowerCase();

      let parsedMaterials: MaterialItem[];

      if (fileName.includes('.litematic')) {
        parsedMaterials = await parseLitematic(buffer);
      } else if (fileName.includes('.schem')) {
        parsedMaterials = await parseSchem(buffer);
      } else if (fileName.includes('.schematic')) {
        parsedMaterials = await parseSchematic(buffer);
      } else {
        // Try to auto-detect format based on NBT structure
        try {
          parsedMaterials = await parseLitematic(buffer);
        } catch {
          try {
            parsedMaterials = await parseSchem(buffer);
          } catch {
            parsedMaterials = await parseSchematic(buffer);
          }
        }
      }

      setMaterials(parsedMaterials);

      // Cache parsed materials in Supabase (if we have a build ID and materials)
      if (resolvedBuildId && parsedMaterials.length > 0) {
        const totalBlocks = parsedMaterials.reduce((sum, item) => sum + item.quantity, 0);
        
        // Use upsert to handle both insert and update
        await supabase
          .from('build_materials')
          .upsert({
            build_id: resolvedBuildId,
            materials: parsedMaterials as unknown as Record<string, unknown>[],
            total_blocks: totalBlocks,
          } as any, { onConflict: 'build_id' });
      }
    } catch (err) {
      console.error('Schematic parsing error:', err);
      setError(err instanceof Error ? err.message : 'Unable to parse schematic');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (schematicUrl) {
      parseSchematicFile(schematicUrl, buildId);
    }
  }, [schematicUrl, buildId, parseSchematicFile]);

  return { materials, error, isLoading };
};
