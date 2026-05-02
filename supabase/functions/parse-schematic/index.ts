import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function cleanDisplayName(blockId: string): string {
  // minecraft:oak_log → Oak Log
  const name = blockId.replace(/^minecraft:/, "").replace(/[\[{].*/g, "");
  return name
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function stripProperties(blockId: string): string {
  // minecraft:oak_stairs[facing=north,...] → minecraft:oak_stairs
  return blockId.replace(/[\[{].*/g, "");
}

const AIR_BLOCKS = new Set([
  "minecraft:air",
  "minecraft:cave_air",
  "minecraft:void_air",
]);

// ── Minimal NBT reader (big-endian, gzip-compressed) ────────────────────────

class NBTReader {
  private view: DataView;
  private offset = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.offset = 0;
  }

  private readByte(): number {
    return this.view.getInt8(this.offset++);
  }
  private readUByte(): number {
    return this.view.getUint8(this.offset++);
  }
  private readShort(): number {
    const v = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return v;
  }
  private readUShort(): number {
    const v = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return v;
  }
  private readInt(): number {
    const v = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return v;
  }
  private readLong(): bigint {
    const v = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return v;
  }
  private readFloat(): number {
    const v = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return v;
  }
  private readDouble(): number {
    const v = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return v;
  }
  private readString(): string {
    const len = this.readUShort();
    const bytes = new Uint8Array(this.view.buffer, this.offset, len);
    this.offset += len;
    return new TextDecoder("utf-8").decode(bytes);
  }

  private readPayload(tagType: number): any {
    switch (tagType) {
      case 1:
        return this.readByte();
      case 2:
        return this.readShort();
      case 3:
        return this.readInt();
      case 4:
        return this.readLong();
      case 5:
        return this.readFloat();
      case 6:
        return this.readDouble();
      case 7: {
        const len = this.readInt();
        const arr = new Int8Array(len);
        for (let i = 0; i < len; i++) arr[i] = this.readByte();
        return arr;
      }
      case 8:
        return this.readString();
      case 9: {
        const listType = this.readUByte();
        const listLen = this.readInt();
        const list: any[] = [];
        for (let i = 0; i < listLen; i++) list.push(this.readPayload(listType));
        return list;
      }
      case 10:
        return this.readCompound();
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

  private readCompound(): Record<string, any> {
    const result: Record<string, any> = {};
    while (true) {
      const type = this.readUByte();
      if (type === 0) break; // TAG_End
      const name = this.readString();
      result[name] = this.readPayload(type);
    }
    return result;
  }

  public parse(): { name: string; value: any } {
    const type = this.readUByte();
    if (type !== 10) throw new Error("Root tag must be TAG_Compound");
    const name = this.readString();
    const value = this.readCompound();
    return { name, value };
  }
}

async function decompressGzip(data: Uint8Array): Promise<ArrayBuffer> {
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  writer.write(data);
  writer.close();
  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const totalLen = chunks.reduce((s, c) => s + c.length, 0);
  const result = new Uint8Array(totalLen);
  let off = 0;
  for (const c of chunks) {
    result.set(c, off);
    off += c.length;
  }
  return result.buffer;
}

// ── Parsers ─────────────────────────────────────────────────────────────────

function parseSchemSponge(root: Record<string, any>): Map<string, number> {
  // Sponge schematic: root has Palette (compound: blockId→int) and BlockData (byte array with varint)
  const schematic = root["Schematic"] || root;
  const palette: Record<string, number> = schematic["Palette"] || {};
  const blockData: Int8Array = schematic["BlockData"];

  if (!blockData) throw new Error("No BlockData found in .schem");

  // Reverse palette: index → blockId
  const indexToBlock: Map<number, string> = new Map();
  for (const [blockId, idx] of Object.entries(palette)) {
    indexToBlock.set(idx as number, stripProperties(blockId));
  }

  // Read varint-encoded block data
  const counts = new Map<string, number>();
  let i = 0;
  while (i < blockData.length) {
    let value = 0;
    let shift = 0;
    let b: number;
    do {
      b = blockData[i++] & 0xff;
      value |= (b & 0x7f) << shift;
      shift += 7;
    } while ((b & 0x80) !== 0);

    const blockId = indexToBlock.get(value);
    if (blockId) {
      counts.set(blockId, (counts.get(blockId) || 0) + 1);
    }
  }
  return counts;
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

function parseSchematicMCEdit(root: Record<string, any>): Map<string, number> {
  const schematic = root["Schematic"] || root;
  const blocks: Int8Array = schematic["Blocks"];
  if (!blocks) throw new Error("No Blocks array found in .schematic");

  const counts = new Map<string, number>();
  for (let i = 0; i < blocks.length; i++) {
    const id = blocks[i] & 0xff;
    if (id === 0) continue; // air
    const blockId = LEGACY_BLOCK_MAP[id] || `minecraft:unknown_${id}`;
    counts.set(blockId, (counts.get(blockId) || 0) + 1);
  }
  return counts;
}

// Also handle .litematic (Litematica format)
function parseLitematic(root: Record<string, any>): Map<string, number> {
  const counts = new Map<string, number>();
  const regions = root["Regions"] || root["regions"];
  if (!regions) throw new Error("No Regions found in .litematic");

  for (const regionName of Object.keys(regions)) {
    const region = regions[regionName];
    const palette: any[] = region["BlockStatePalette"];
    const blockStates: bigint[] = region["BlockStates"];
    const size = region["Size"] || {};
    const volume = Math.abs((size.x || size.X || 1) * (size.y || size.Y || 1) * (size.z || size.Z || 1));

    if (!palette || !blockStates) continue;

    const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(palette.length)));
    const mask = BigInt((1 << bitsPerEntry) - 1);

    for (let i = 0; i < volume; i++) {
      const bitIndex = BigInt(i) * BigInt(bitsPerEntry);
      const longIndex = Number(bitIndex / 64n);
      const bitOffset = bitIndex % 64n;

      if (longIndex >= blockStates.length) break;

      let value: bigint;
      const longVal = BigInt.asUintN(64, blockStates[longIndex]);

      if (bitOffset + BigInt(bitsPerEntry) <= 64n) {
        value = (longVal >> bitOffset) & mask;
      } else {
        // Spans two longs
        const nextLong = longIndex + 1 < blockStates.length
          ? BigInt.asUintN(64, blockStates[longIndex + 1])
          : 0n;
        value = ((longVal >> bitOffset) | (nextLong << (64n - bitOffset))) & mask;
      }

      const idx = Number(value);
      if (idx < palette.length) {
        const entry = palette[idx];
        const blockId = stripProperties(entry["Name"] || "minecraft:air");
        counts.set(blockId, (counts.get(blockId) || 0) + 1);
      }
    }
  }
  return counts;
}

// ── Main handler ────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { build_id, file_url } = await req.json();

    if (!build_id || !file_url) {
      return new Response(
        JSON.stringify({ error: "Missing build_id or file_url" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase admin client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // ── AuthN/AuthZ: require an authenticated admin caller ─────────────
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: isAdmin, error: roleErr } = await supabase.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    if (roleErr || isAdmin !== true) {
      return new Response(
        JSON.stringify({ error: "Forbidden: admin role required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── SSRF guard: only allow URLs from this project's Supabase storage ──
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(file_url);
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid file_url" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const allowedHost = new URL(supabaseUrl).host;
    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.host !== allowedHost ||
      !parsedUrl.pathname.startsWith("/storage/v1/")
    ) {
      return new Response(
        JSON.stringify({ error: "file_url must point to this project's Supabase storage" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Download the file
    console.log("Downloading schematic from:", file_url);
    const fileRes = await fetch(file_url);
    if (!fileRes.ok) throw new Error(`Failed to download file: ${fileRes.status}`);
    const fileBytes = new Uint8Array(await fileRes.arrayBuffer());

    // Decompress gzip
    let nbtBuffer: ArrayBuffer;
    try {
      nbtBuffer = await decompressGzip(fileBytes);
    } catch {
      // Might not be gzipped
      nbtBuffer = fileBytes.buffer;
    }

    // Parse NBT
    const reader = new NBTReader(nbtBuffer);
    const nbt = reader.parse();
    const root = nbt.value;

    // Detect format and parse
    let materialCounts: Map<string, number>;

    if (root["Regions"] || root["regions"]) {
      // Litematica format
      console.log("Detected Litematica format");
      materialCounts = parseLitematic(root);
    } else {
      // Check for Sponge .schem or nested under "Schematic"
      const inner = root["Schematic"] || root;
      if (inner["Palette"] && inner["BlockData"]) {
        console.log("Detected Sponge .schem format");
        materialCounts = parseSchemSponge(root);
      } else if (inner["Blocks"]) {
        console.log("Detected MCEdit .schematic format");
        materialCounts = parseSchematicMCEdit(root);
      } else {
        throw new Error("Unrecognized schematic format");
      }
    }

    // Filter out air blocks and zero counts
    for (const blockId of AIR_BLOCKS) materialCounts.delete(blockId);
    for (const [k, v] of materialCounts) {
      if (v === 0) materialCounts.delete(k);
    }

    // Sort by quantity descending
    const sorted = [...materialCounts.entries()].sort((a, b) => b[1] - a[1]);

    // Ensure all blocks exist in minecraft_items
    const blockIds = sorted.map(([id]) => id);
    const { data: existingItems } = await supabase
      .from("minecraft_items")
      .select("id, block_id")
      .in("block_id", blockIds);

    const existingMap = new Map<string, string>();
    for (const item of existingItems || []) {
      existingMap.set(item.block_id, item.id);
    }

    // Insert missing items
    const missing = blockIds.filter((id) => !existingMap.has(id));
    if (missing.length > 0) {
      const newItems = missing.map((blockId) => ({
        block_id: blockId,
        name: cleanDisplayName(blockId),
        image_url: `https://minecraft-item-images.pages.dev/${blockId.replace("minecraft:", "")}.png`,
      }));

      const { data: inserted, error: insertErr } = await supabase
        .from("minecraft_items")
        .upsert(newItems, { onConflict: "block_id" })
        .select("id, block_id");

      if (insertErr) console.error("Error inserting minecraft_items:", insertErr);
      for (const item of inserted || []) {
        existingMap.set(item.block_id, item.id);
      }
    }

    // Delete old materials for this build
    await supabase.from("build_materials").delete().eq("build_id", build_id);

    // Insert new materials
    const totalBlocks = sorted.reduce((s, [, c]) => s + c, 0);
    const materialsToInsert = sorted.map(([blockId, quantity], i) => ({
      build_id,
      minecraft_item_id: existingMap.get(blockId) || null,
      item_name: cleanDisplayName(blockId),
      block_id: blockId,
      quantity,
      sort_order: i,
      manually_edited: false,
      materials: JSON.stringify({ blockId, quantity }),
      total_blocks: totalBlocks,
    }));

    const { error: matErr } = await supabase.from("build_materials").insert(materialsToInsert);
    if (matErr) throw new Error(`Failed to insert materials: ${matErr.message}`);

    // Update builds.has_schematic
    await supabase.from("builds").update({ has_schematic: true }).eq("id", build_id);

    const result = {
      success: true,
      build_id,
      total_blocks: totalBlocks,
      unique_materials: sorted.length,
    };

    console.log("Parse complete:", result);
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("parse-schematic error:", err);
    return new Response(
      JSON.stringify({ error: String(err?.message || err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
