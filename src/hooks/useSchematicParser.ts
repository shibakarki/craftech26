import { useState, useEffect, useCallback } from 'react';
import { Litematic } from '@kleppe/litematic-reader';
import pako from 'pako';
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
  const cleanId = blockId.split('[')[0];
  const name = cleanId.replace('minecraft:', '').replace(/_/g, ' ');
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Parse .litematic format using the dedicated library for accurate counts
const parseLitematic = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    const litematic = new Litematic(buffer);
    const paletteWithCount = await litematic.getBlockPaletteWithCount();
    
    const materials: MaterialItem[] = [];
    
    for (const key of Object.keys(paletteWithCount)) {
      const item = paletteWithCount[key];
      const blockId = item.block;
      
      if (blockId === 'minecraft:air' || blockId === 'air') continue;
      
      const cleanBlockId = blockId.split('[')[0];
      
      materials.push({
        blockId: cleanBlockId,
        displayName: formatBlockName(cleanBlockId),
        quantity: item.count,
      });
    }
    
    return materials.sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing litematic with library:', error);
    throw new Error('Failed to parse litematic file');
  }
};

// Simple NBT tag types
const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_SHORT = 2;
const TAG_INT = 3;
const TAG_LONG = 4;
const TAG_FLOAT = 5;
const TAG_DOUBLE = 6;
const TAG_BYTE_ARRAY = 7;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;
const TAG_INT_ARRAY = 11;
const TAG_LONG_ARRAY = 12;

class NBTReader {
  private view: DataView;
  private offset: number = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
  }

  readByte(): number {
    return this.view.getInt8(this.offset++);
  }

  readUByte(): number {
    return this.view.getUint8(this.offset++);
  }

  readShort(): number {
    const val = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return val;
  }

  readInt(): number {
    const val = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readLong(): bigint {
    const val = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return val;
  }

  readFloat(): number {
    const val = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readDouble(): number {
    const val = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return val;
  }

  readString(): string {
    const length = this.readShort();
    const bytes = new Uint8Array(this.view.buffer, this.offset, length);
    this.offset += length;
    return new TextDecoder('utf-8').decode(bytes);
  }

  readByteArray(): number[] {
    const length = this.readInt();
    const arr: number[] = [];
    for (let i = 0; i < length; i++) {
      arr.push(this.readByte());
    }
    return arr;
  }

  readIntArray(): number[] {
    const length = this.readInt();
    const arr: number[] = [];
    for (let i = 0; i < length; i++) {
      arr.push(this.readInt());
    }
    return arr;
  }

  readTag(tagType: number): any {
    switch (tagType) {
      case TAG_END: return null;
      case TAG_BYTE: return this.readByte();
      case TAG_SHORT: return this.readShort();
      case TAG_INT: return this.readInt();
      case TAG_LONG: return Number(this.readLong());
      case TAG_FLOAT: return this.readFloat();
      case TAG_DOUBLE: return this.readDouble();
      case TAG_BYTE_ARRAY: return this.readByteArray();
      case TAG_STRING: return this.readString();
      case TAG_LIST: {
        const listType = this.readByte();
        const length = this.readInt();
        const list: any[] = [];
        for (let i = 0; i < length; i++) {
          list.push(this.readTag(listType));
        }
        return list;
      }
      case TAG_COMPOUND: return this.readCompound();
      case TAG_INT_ARRAY: return this.readIntArray();
      case TAG_LONG_ARRAY: {
        const length = this.readInt();
        const arr: number[] = [];
        for (let i = 0; i < length; i++) {
          arr.push(Number(this.readLong()));
        }
        return arr;
      }
      default:
        throw new Error(`Unknown NBT tag type: ${tagType}`);
    }
  }

  readCompound(): Record<string, any> {
    const result: Record<string, any> = {};
    while (true) {
      const tagType = this.readByte();
      if (tagType === TAG_END) break;
      const name = this.readString();
      result[name] = this.readTag(tagType);
    }
    return result;
  }

  parse(): { name: string; value: Record<string, any> } {
    const tagType = this.readByte();
    if (tagType !== TAG_COMPOUND) {
      throw new Error('NBT root must be a compound tag');
    }
    const name = this.readString();
    const value = this.readCompound();
    return { name, value };
  }
}

// Parse .schematic format (MCEdit - legacy)
const parseSchematic = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    let data: ArrayBuffer;
    
    try {
      const uint8 = new Uint8Array(buffer);
      const decompressed = pako.ungzip(uint8);
      data = decompressed.buffer;
    } catch {
      data = buffer;
    }
    
    const reader = new NBTReader(data);
    const nbtData = reader.parse().value;
    const materials: Record<string, number> = {};
    
    const blocks = nbtData?.Blocks as number[];
    
    if (!blocks || !Array.isArray(blocks)) {
      throw new Error('Invalid schematic format: no blocks found');
    }
    
    for (let i = 0; i < blocks.length; i++) {
      const blockId = blocks[i];
      if (blockId === 0) continue;
      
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
    let data: ArrayBuffer;
    
    try {
      const uint8 = new Uint8Array(buffer);
      const decompressed = pako.ungzip(uint8);
      data = decompressed.buffer;
    } catch {
      data = buffer;
    }
    
    const reader = new NBTReader(data);
    const nbtData = reader.parse().value;
    const materials: Record<string, number> = {};
    
    // Try Sponge Schematic v2/v3 format
    const schematic = nbtData?.Schematic || nbtData;
    const palette = schematic?.Palette as Record<string, number>;
    const blockData = (schematic?.BlockData || schematic?.Data) as number[];
    
    if (!palette || !blockData) {
      throw new Error('Invalid schem format: missing palette or block data');
    }
    
    // Create reverse palette (index -> block name)
    const reversePalette: Record<number, string> = {};
    for (const blockName of Object.keys(palette)) {
      const index = palette[blockName];
      reversePalette[index] = blockName;
    }
    
    // Count blocks using varint decoding
    let i = 0;
    while (i < blockData.length) {
      let value = 0;
      let shift = 0;
      
      while (i < blockData.length) {
        const byte = blockData[i++];
        value |= (byte & 0x7F) << shift;
        if ((byte & 0x80) === 0) break;
        shift += 7;
      }
      
      const blockName = reversePalette[value];
      if (blockName && blockName !== 'minecraft:air' && blockName !== 'air') {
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
