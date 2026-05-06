// Client-side parser for .litematic / .schem / .schematic files.
// Returns a voxel grid suitable for 3D rendering.
//
// This mirrors supabase/functions/parse-schematic/index.ts but produces a 3D
// volume (positions of every block) instead of just block counts.

import pako from "pako";

export type BlockFormat = "litematic" | "schem" | "schematic";

export interface VoxelGrid {
  format: BlockFormat;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  /** palette index per cell, in (y * sizeX * sizeZ + z * sizeX + x) order. -1 = air */
  cells: Int16Array;
  /** block id (without [state]) per palette index */
  palette: string[];
  /** counts per blockId (excluding air) */
  counts: Map<string, number>;
  totalBlocks: number;
}

const AIR_BLOCKS = new Set([
  "minecraft:air",
  "minecraft:cave_air",
  "minecraft:void_air",
]);

function stripProperties(blockId: string): string {
  return blockId.replace(/[\[{].*/g, "");
}

/** Preserve a normalized "name[k=v,...]" form when properties exist. */
function withProperties(name: string, props?: Record<string, unknown> | null): string {
  if (!props || typeof props !== "object") return name;
  const keys = Object.keys(props).sort();
  if (keys.length === 0) return name;
  return `${name}[${keys.map((k) => `${k}=${String(props[k as keyof typeof props])}`).join(",")}]`;
}

// ── Minimal NBT reader (big-endian) ───────────────────────────────────

class NBTReader {
  private view: DataView;
  private offset = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
  }

  private readByte() { return this.view.getInt8(this.offset++); }
  private readUByte() { return this.view.getUint8(this.offset++); }
  private readShort() { const v = this.view.getInt16(this.offset, false); this.offset += 2; return v; }
  private readUShort() { const v = this.view.getUint16(this.offset, false); this.offset += 2; return v; }
  private readInt() { const v = this.view.getInt32(this.offset, false); this.offset += 4; return v; }
  private readLong() { const v = this.view.getBigInt64(this.offset, false); this.offset += 8; return v; }
  private readFloat() { const v = this.view.getFloat32(this.offset, false); this.offset += 4; return v; }
  private readDouble() { const v = this.view.getFloat64(this.offset, false); this.offset += 8; return v; }
  private readString() {
    const len = this.readUShort();
    const bytes = new Uint8Array(this.view.buffer, this.view.byteOffset + this.offset, len);
    this.offset += len;
    return new TextDecoder("utf-8").decode(bytes);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readPayload(tagType: number): any {
    switch (tagType) {
      case 1: return this.readByte();
      case 2: return this.readShort();
      case 3: return this.readInt();
      case 4: return this.readLong();
      case 5: return this.readFloat();
      case 6: return this.readDouble();
      case 7: {
        const len = this.readInt();
        const arr = new Int8Array(len);
        for (let i = 0; i < len; i++) arr[i] = this.readByte();
        return arr;
      }
      case 8: return this.readString();
      case 9: {
        const listType = this.readUByte();
        const listLen = this.readInt();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const list: any[] = [];
        for (let i = 0; i < listLen; i++) list.push(this.readPayload(listType));
        return list;
      }
      case 10: return this.readCompound();
      case 11: {
        const len = this.readInt();
        const arr = new Int32Array(len);
        for (let i = 0; i < len; i++) arr[i] = this.readInt();
        return arr;
      }
      case 12: {
        const len = this.readInt();
        const arr: bigint[] = [];
        for (let i = 0; i < len; i++) arr.push(this.readLong());
        return arr;
      }
      default:
        throw new Error(`Unknown NBT tag type: ${tagType}`);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readCompound(): Record<string, any> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: Record<string, any> = {};
    while (true) {
      const type = this.readUByte();
      if (type === 0) break;
      const name = this.readString();
      result[name] = this.readPayload(type);
    }
    return result;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public parse(): { name: string; value: any } {
    const type = this.readUByte();
    if (type !== 10) throw new Error("Root tag must be TAG_Compound");
    const name = this.readString();
    const value = this.readCompound();
    return { name, value };
  }
}

function maybeDecompressGzip(data: Uint8Array): Uint8Array {
  // gzip magic: 0x1f 0x8b
  if (data.length >= 2 && data[0] === 0x1f && data[1] === 0x8b) {
    return pako.ungzip(data);
  }
  return data;
}

// ── Format-specific volume parsers ────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseSpongeSchem(root: Record<string, any>): VoxelGrid {
  const schematic = root["Schematic"] || root;
  const palette: Record<string, number> = schematic["Palette"] || {};
  const blockData: Int8Array = schematic["BlockData"];
  const width: number = schematic["Width"];
  const height: number = schematic["Height"];
  const length: number = schematic["Length"];

  if (!blockData || !width || !height || !length) {
    throw new Error("Invalid .schem file (missing dimensions or block data)");
  }

  // Build palette: index -> blockId (keep state props, e.g. "minecraft:observer[facing=up]")
  const indexToBlock: string[] = [];
  for (const [blockId, idx] of Object.entries(palette)) {
    indexToBlock[idx as number] = blockId;
  }

  // Map indexToBlock -> packed palette index (de-duplicated by stripped id)
  const packedPalette: string[] = [];
  const remap: Int32Array = new Int32Array(indexToBlock.length);
  const seen = new Map<string, number>();
  for (let i = 0; i < indexToBlock.length; i++) {
    const id = indexToBlock[i] || "minecraft:air";
    let pi = seen.get(id);
    if (pi === undefined) {
      pi = packedPalette.length;
      packedPalette.push(id);
      seen.set(id, pi);
    }
    remap[i] = pi;
  }

  const total = width * height * length;
  const cells = new Int16Array(total).fill(-1);
  const counts = new Map<string, number>();
  let totalBlocks = 0;

  // Sponge block order: Y, then Z, then X
  let i = 0;
  let cellIdx = 0;
  while (i < blockData.length && cellIdx < total) {
    let value = 0;
    let shift = 0;
    let b: number;
    do {
      b = blockData[i++] & 0xff;
      value |= (b & 0x7f) << shift;
      shift += 7;
    } while ((b & 0x80) !== 0);

    const pi = remap[value];
    const blockId = packedPalette[pi];
    if (blockId && !AIR_BLOCKS.has(blockId)) {
      cells[cellIdx] = pi;
      const k = stripProperties(blockId);
      counts.set(k, (counts.get(k) || 0) + 1);
      totalBlocks++;
    }
    cellIdx++;
  }

  return {
    format: "schem",
    sizeX: width,
    sizeY: height,
    sizeZ: length,
    cells,
    palette: packedPalette,
    counts,
    totalBlocks,
  };
}

// Classic numeric ID → namespaced mapping (most common blocks)
const LEGACY_BLOCK_MAP: Record<number, string> = {
  1: "minecraft:stone", 2: "minecraft:grass_block", 3: "minecraft:dirt",
  4: "minecraft:cobblestone", 5: "minecraft:oak_planks", 6: "minecraft:oak_sapling",
  7: "minecraft:bedrock", 12: "minecraft:sand", 13: "minecraft:gravel",
  14: "minecraft:gold_ore", 15: "minecraft:iron_ore", 16: "minecraft:coal_ore",
  17: "minecraft:oak_log", 18: "minecraft:oak_leaves", 20: "minecraft:glass",
  22: "minecraft:lapis_block", 24: "minecraft:sandstone", 35: "minecraft:white_wool",
  41: "minecraft:gold_block", 42: "minecraft:iron_block", 43: "minecraft:smooth_stone_slab",
  44: "minecraft:smooth_stone_slab", 45: "minecraft:bricks", 46: "minecraft:tnt",
  47: "minecraft:bookshelf", 48: "minecraft:mossy_cobblestone", 49: "minecraft:obsidian",
  50: "minecraft:torch", 53: "minecraft:oak_stairs", 54: "minecraft:chest",
  56: "minecraft:diamond_ore", 57: "minecraft:diamond_block", 58: "minecraft:crafting_table",
  61: "minecraft:furnace", 65: "minecraft:ladder", 67: "minecraft:cobblestone_stairs",
  73: "minecraft:redstone_ore", 79: "minecraft:ice", 80: "minecraft:snow_block",
  82: "minecraft:clay", 85: "minecraft:oak_fence", 86: "minecraft:carved_pumpkin",
  87: "minecraft:netherrack", 88: "minecraft:soul_sand", 89: "minecraft:glowstone",
  98: "minecraft:stone_bricks", 102: "minecraft:glass_pane", 109: "minecraft:stone_brick_stairs",
  112: "minecraft:nether_bricks", 114: "minecraft:nether_brick_stairs",
  121: "minecraft:end_stone", 125: "minecraft:oak_slab", 126: "minecraft:oak_slab",
  128: "minecraft:sandstone_stairs", 129: "minecraft:emerald_ore", 133: "minecraft:emerald_block",
  134: "minecraft:spruce_stairs", 135: "minecraft:birch_stairs", 136: "minecraft:jungle_stairs",
  152: "minecraft:redstone_block", 153: "minecraft:nether_quartz_ore", 155: "minecraft:quartz_block",
  156: "minecraft:quartz_stairs", 159: "minecraft:white_terracotta", 162: "minecraft:acacia_log",
  170: "minecraft:hay_block", 172: "minecraft:terracotta", 173: "minecraft:coal_block",
  179: "minecraft:red_sandstone", 180: "minecraft:red_sandstone_stairs",
  201: "minecraft:purpur_block", 203: "minecraft:purpur_stairs",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseMcEditSchematic(root: Record<string, any>): VoxelGrid {
  const schematic = root["Schematic"] || root;
  const blocks: Int8Array = schematic["Blocks"];
  const width: number = schematic["Width"];
  const height: number = schematic["Height"];
  const length: number = schematic["Length"];
  if (!blocks || !width || !height || !length) {
    throw new Error("Invalid .schematic file (missing Blocks/dimensions)");
  }

  const palette: string[] = [];
  const seen = new Map<string, number>();
  const counts = new Map<string, number>();
  const cells = new Int16Array(width * height * length).fill(-1);
  let totalBlocks = 0;

  // MCEdit order: Y, Z, X (same as Sponge)
  for (let y = 0; y < height; y++) {
    for (let z = 0; z < length; z++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width * length + z * width + x;
        const id = blocks[idx] & 0xff;
        if (id === 0) continue;
        const blockId = LEGACY_BLOCK_MAP[id] || `minecraft:legacy_${id}`;
        let pi = seen.get(blockId);
        if (pi === undefined) {
          pi = palette.length;
          palette.push(blockId);
          seen.set(blockId, pi);
        }
        cells[idx] = pi;
        counts.set(blockId, (counts.get(blockId) || 0) + 1);
        totalBlocks++;
      }
    }
  }

  return { format: "schematic", sizeX: width, sizeY: height, sizeZ: length, cells, palette, counts, totalBlocks };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseLitematic(root: Record<string, any>): VoxelGrid {
  const regions = root["Regions"] || root["regions"];
  if (!regions) throw new Error("Invalid .litematic (no Regions)");

  // Collect all region voxels into a global palette + bounding-box-aligned grid.
  // We translate each region to start at (0,0,0) of the union bbox.
  type RegionData = {
    sx: number; sy: number; sz: number;
    ox: number; oy: number; oz: number;
    palette: string[];
    cells: Int16Array; // local cells, palette-indexed (-1 air)
  };
  const regs: RegionData[] = [];

  for (const regionName of Object.keys(regions)) {
    const region = regions[regionName];
    const localPalette: { Name: string }[] = region["BlockStatePalette"];
    const blockStates: bigint[] = region["BlockStates"];
    const size = region["Size"] || {};
    const pos = region["Position"] || {};
    const rsx = Math.abs(size.x || size.X || 1);
    const rsy = Math.abs(size.y || size.Y || 1);
    const rsz = Math.abs(size.z || size.Z || 1);
    const ox = pos.x || pos.X || 0;
    const oy = pos.y || pos.Y || 0;
    const oz = pos.z || pos.Z || 0;

    if (!localPalette || !blockStates) continue;
    const palette = localPalette.map((p) =>
      withProperties(p?.Name || "minecraft:air", (p as { Properties?: Record<string, unknown> })?.Properties),
    );
    const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(palette.length || 1)));
    const mask = BigInt((1 << bitsPerEntry) - 1);
    const volume = rsx * rsy * rsz;
    const cells = new Int16Array(volume).fill(-1);

    for (let i = 0; i < volume; i++) {
      const bitIndex = BigInt(i) * BigInt(bitsPerEntry);
      const longIndex = Number(bitIndex / 64n);
      const bitOffset = bitIndex % 64n;
      if (longIndex >= blockStates.length) break;

      const longVal = BigInt.asUintN(64, blockStates[longIndex]);
      let value: bigint;
      if (bitOffset + BigInt(bitsPerEntry) <= 64n) {
        value = (longVal >> bitOffset) & mask;
      } else {
        const nextLong = longIndex + 1 < blockStates.length
          ? BigInt.asUintN(64, blockStates[longIndex + 1])
          : 0n;
        value = ((longVal >> bitOffset) | (nextLong << (64n - bitOffset))) & mask;
      }
      const idx = Number(value);
      if (idx >= 0 && idx < palette.length) {
        const blockId = palette[idx];
        if (!AIR_BLOCKS.has(blockId)) cells[i] = idx;
      }
    }

    regs.push({ sx: rsx, sy: rsy, sz: rsz, ox, oy, oz, palette, cells });
  }

  if (regs.length === 0) throw new Error("Litematic has no readable regions");

  // Compute global bounding box
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const r of regs) {
    minX = Math.min(minX, r.ox);
    minY = Math.min(minY, r.oy);
    minZ = Math.min(minZ, r.oz);
    maxX = Math.max(maxX, r.ox + r.sx);
    maxY = Math.max(maxY, r.oy + r.sy);
    maxZ = Math.max(maxZ, r.oz + r.sz);
  }
  const sizeX = Math.max(1, maxX - minX);
  const sizeY = Math.max(1, maxY - minY);
  const sizeZ = Math.max(1, maxZ - minZ);

  // Global packed palette
  const palette: string[] = [];
  const seen = new Map<string, number>();
  const cells = new Int16Array(sizeX * sizeY * sizeZ).fill(-1);
  const counts = new Map<string, number>();
  let totalBlocks = 0;

  for (const r of regs) {
    const localToGlobal = new Int32Array(r.palette.length);
    for (let i = 0; i < r.palette.length; i++) {
      const id = r.palette[i];
      let gi = seen.get(id);
      if (gi === undefined) {
        gi = palette.length;
        palette.push(id);
        seen.set(id, gi);
      }
      localToGlobal[i] = gi;
    }
    for (let y = 0; y < r.sy; y++) {
      for (let z = 0; z < r.sz; z++) {
        for (let x = 0; x < r.sx; x++) {
          const li = y * r.sx * r.sz + z * r.sx + x;
          const lp = r.cells[li];
          if (lp < 0) continue;
          const blockId = r.palette[lp];
          if (AIR_BLOCKS.has(blockId)) continue;
          const gi = localToGlobal[lp];
          const gx = (r.ox - minX) + x;
          const gy = (r.oy - minY) + y;
          const gz = (r.oz - minZ) + z;
          if (gx < 0 || gy < 0 || gz < 0 || gx >= sizeX || gy >= sizeY || gz >= sizeZ) continue;
          const ci = gy * sizeX * sizeZ + gz * sizeX + gx;
          cells[ci] = gi;
          counts.set(stripProperties(blockId), (counts.get(stripProperties(blockId)) || 0) + 1);
          totalBlocks++;
        }
      }
    }
  }

  return { format: "litematic", sizeX, sizeY, sizeZ, cells, palette, counts, totalBlocks };
}

// ── Public API ────────────────────────────────────────────────────────

export function detectFormat(fileName: string): BlockFormat | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".litematic")) return "litematic";
  if (lower.endsWith(".schem")) return "schem";
  if (lower.endsWith(".schematic")) return "schematic";
  return null;
}

export async function parseSchematic(buffer: ArrayBuffer, hintFormat?: BlockFormat): Promise<VoxelGrid> {
  const decompressed = maybeDecompressGzip(new Uint8Array(buffer));
  // Copy into a fresh ArrayBuffer to avoid SharedArrayBuffer typing/runtime issues
  const ab = new ArrayBuffer(decompressed.byteLength);
  new Uint8Array(ab).set(decompressed);
  const reader = new NBTReader(ab);
  const nbt = reader.parse();
  const root = nbt.value;

  // Auto-detect format from NBT content
  if (root["Regions"] || root["regions"]) {
    return parseLitematic(root);
  }
  const inner = root["Schematic"] || root;
  if (inner["Palette"] && inner["BlockData"]) {
    return parseSpongeSchem(root);
  }
  if (inner["Blocks"]) {
    return parseMcEditSchematic(root);
  }
  if (hintFormat === "litematic") return parseLitematic(root);
  if (hintFormat === "schem") return parseSpongeSchem(root);
  if (hintFormat === "schematic") return parseMcEditSchematic(root);
  throw new Error("Unrecognized schematic format");
}

// ── Color palette helper ──────────────────────────────────────────────

/** Friendly default colors for common Minecraft blocks (#RRGGBB). */
export const BLOCK_COLOR_HINTS: Record<string, string> = {
  "minecraft:stone": "#7d7d7d",
  "minecraft:cobblestone": "#828282",
  "minecraft:dirt": "#8b6c3e",
  "minecraft:grass_block": "#5b8c34",
  "minecraft:sand": "#dcd29a",
  "minecraft:gravel": "#827e7c",
  "minecraft:bedrock": "#444444",
  "minecraft:oak_planks": "#a78049",
  "minecraft:oak_log": "#6e5430",
  "minecraft:oak_leaves": "#3a7a2a",
  "minecraft:spruce_log": "#43321e",
  "minecraft:birch_log": "#d6c9a0",
  "minecraft:jungle_log": "#7a5e36",
  "minecraft:acacia_log": "#a85a2c",
  "minecraft:dark_oak_log": "#3b2916",
  "minecraft:glass": "#d8f0ff",
  "minecraft:water": "#3056b3",
  "minecraft:lava": "#d96b1c",
  "minecraft:bricks": "#9a4f3b",
  "minecraft:bookshelf": "#a78049",
  "minecraft:obsidian": "#1c1330",
  "minecraft:netherrack": "#6e2a2a",
  "minecraft:nether_bricks": "#3a1818",
  "minecraft:soul_sand": "#5a4530",
  "minecraft:glowstone": "#f7d96a",
  "minecraft:end_stone": "#dfd9a7",
  "minecraft:diamond_block": "#5fe3d8",
  "minecraft:gold_block": "#f1c637",
  "minecraft:iron_block": "#dadada",
  "minecraft:emerald_block": "#36c14d",
  "minecraft:redstone_block": "#a52121",
  "minecraft:lapis_block": "#234ea0",
  "minecraft:coal_block": "#1a1a1a",
  "minecraft:quartz_block": "#ece5d9",
  "minecraft:hay_block": "#c9a637",
  "minecraft:terracotta": "#9b6541",
  "minecraft:white_wool": "#eeeeee",
  "minecraft:white_terracotta": "#d2a78b",
  "minecraft:purpur_block": "#a673a3",
  "minecraft:smooth_stone_slab": "#8c8c8c",
  "minecraft:snow_block": "#f5fbff",
  "minecraft:ice": "#a4d3f5",
  "minecraft:clay": "#a3a8b4",
  "minecraft:tnt": "#cc3a30",
  "minecraft:torch": "#e6c34a",
  "minecraft:chest": "#8a5a26",
  "minecraft:furnace": "#6b6b6b",
  "minecraft:crafting_table": "#7e5530",
};

/** Hash-based fallback color (deterministic per blockId). */
export function colorForBlockId(blockId: string): string {
  const hint = BLOCK_COLOR_HINTS[blockId];
  if (hint) return hint;
  let h = 2166136261;
  for (let i = 0; i < blockId.length; i++) {
    h ^= blockId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Clamp to a pleasant HSL range
  const hue = Math.abs(h) % 360;
  return hslToHex(hue, 45, 55);
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const v = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return Math.round(v * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}