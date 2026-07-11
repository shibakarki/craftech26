import * as THREE from "three";
import { setupAnimatedTexture } from "./animatedTextures";

const PRIMARY_BASE =
  "https://raw.githubusercontent.com/shibakarki/mc-assets/index/blocks";
const FALLBACK_BASE =
  "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures/block";

export interface FaceTextures {
  top: string;
  bottom: string;
  north: string;
  south: string;
  east: string;
  west: string;
  tint?: string;
  tintFaces?: Array<"top" | "bottom" | "north" | "south" | "east" | "west">;
  transparent?: boolean;
  cutout?: boolean;
}

const GRASS_TINT = "#79c05a";
const LEAVES_TINT = "#5fa44b";

function clean(id: string): string {
  return id.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
}

/** Parse "name[k=v,k2=v2]" into a property record. Returns {} if absent. */
export function parseBlockState(blockId: string): Record<string, string> {
  const m = blockId.match(/\[([^\]]*)\]/);
  if (!m) return {};
  const out: Record<string, string> = {};
  for (const pair of m[1].split(",")) {
    const [k, v] = pair.split("=");
    if (k && v !== undefined) out[k.trim().toLowerCase()] = v.trim().toLowerCase();
  }
  return out;
}

function uniform(name: string): FaceTextures {
  return { top: name, bottom: name, north: name, south: name, east: name, west: name };
}

function all(top: string, bottom: string, side: string): FaceTextures {
  return { top, bottom, north: side, south: side, east: side, west: side };
}

/** Build face map where one horizontal face is "front". `facing` is the side the front faces. */
function directionalSides(
  top: string, bottom: string, side: string, front: string,
  facing: "north" | "south" | "east" | "west",
): FaceTextures {
  const f: FaceTextures = { top, bottom, north: side, south: side, east: side, west: side };
  f[facing] = front;
  return f;
}

/** Front faces up or down (observer/piston/dropper pointing vertically). */
function verticalFront(top: string, bottom: string, side: string, front: string, dir: "up" | "down"): FaceTextures {
  if (dir === "up") return { top: front, bottom, north: side, south: side, east: side, west: side };
  return { top, bottom: front, north: side, south: side, east: side, west: side };
}

export function resolveFaces(blockId: string): FaceTextures {
  const id = clean(blockId);
  const state = parseBlockState(blockId);
  const facing = (state.facing || "north") as "north" | "south" | "east" | "west" | "up" | "down";

  if (id === "grass_block") {
    return {
      top: "grass_block_top",
      bottom: "dirt",
      north: "grass_block_side",
      south: "grass_block_side",
      east: "grass_block_side",
      west: "grass_block_side",
      tint: GRASS_TINT,
      tintFaces: ["top"],
    };
  }
  if (id === "mycelium") return all("mycelium_top", "dirt", "mycelium_side");
  if (id === "podzol") return all("podzol_top", "dirt", "podzol_side");

  // Animated/special textures whose base name has a "_still" suffix.
  if (id === "water") {
    const f = uniform("water_still");
    f.tint = "#3f76e4";
    f.transparent = true;
    return f;
  }
  if (id === "lava") return uniform("lava_still");

  // Hopper: top uses hopper_top, sides use hopper_outside, bottom = inside.
  if (id === "hopper") return all("hopper_top", "hopper_inside", "hopper_outside");

  // Rails — texture lives on the top face, sides are unused (geometry is flat).
  if (id === "rail" || id === "powered_rail" || id === "detector_rail" || id === "activator_rail") {
    const powered = state.powered === "true";
    let tex = id;
    if (id === "powered_rail" || id === "detector_rail" || id === "activator_rail") {
      tex = powered ? `${id}_on` : id;
    }
    return { top: tex, bottom: tex, north: tex, south: tex, east: tex, west: tex, transparent: true, cutout: true };
  }

  // Tripwire — thin flat string on the floor.
  if (id === "tripwire") {
    return { ...uniform("tripwire"), transparent: true, cutout: true };
  }

  // Tripwire hook — base + hook texture.
  if (id === "tripwire_hook") {
    return all("tripwire_hook", "tripwire_hook", "tripwire_hook");
  }

  // Observer
  if (id === "observer") {
    const top = "observer_top", side = "observer_side", back = "observer_back", front = "observer_front";
    if (facing === "up") return verticalFront(top, back, side, front, "up");
    if (facing === "down") return verticalFront(top, back, side, front, "down");
    const f: FaceTextures = { top: side, bottom: side, north: side, south: side, east: side, west: side };
    f[facing as "north"|"south"|"east"|"west"] = front;
    const opp = { north: "south", south: "north", east: "west", west: "east" } as const;
    f[opp[facing as "north"|"south"|"east"|"west"]] = back;
    return f;
  }

  // Pistons
  if (id === "piston" || id === "sticky_piston") {
    const top = id === "sticky_piston" ? "piston_top_sticky" : "piston_top";
    const side = "piston_side", bottom = "piston_bottom";
    if (facing === "up") return verticalFront(side, bottom, side, top, "up");
    if (facing === "down") return verticalFront(top, bottom, side, bottom, "down");
    const f: FaceTextures = { top: side, bottom: side, north: side, south: side, east: side, west: side };
    f[facing as "north"|"south"|"east"|"west"] = top;
    return f;
  }

  // Dispenser / Dropper
  if (id === "dispenser" || id === "dropper") {
    const front = id === "dispenser" ? "dispenser_front" : "dropper_front";
    const top = "furnace_top", side = "furnace_side";
    if (facing === "up") return verticalFront(front, top, side, front, "up");
    if (facing === "down") return verticalFront(top, front, side, front, "down");
    const f: FaceTextures = { top, bottom: top, north: side, south: side, east: side, west: side };
    f[facing as "north"|"south"|"east"|"west"] = front;
    return f;
  }

  // Furnace / Blast Furnace / Smoker (lit state if available)
  if (id === "furnace" || id === "blast_furnace" || id === "smoker") {
    const lit = state.lit === "true";
    const front = `${id}_front${lit ? "_on" : ""}`;
    const fallbackFront = `${id}_front`;
    const side = `${id}_side`;
    const top = `${id}_top`;
    const useFront = lit ? front : fallbackFront;
    if (facing === "up" || facing === "down") return all(top, top, side);
    return directionalSides(top, top, side, useFront, facing as "north"|"south"|"east"|"west");
  }

  // Barrel
  if (id === "barrel") {
    return all("barrel_top", "barrel_bottom", "barrel_side");
  }

  // Carpets re-use the matching wool texture.
  const carpetMatch = id.match(/^(\w+)_carpet$/);
  if (carpetMatch) return uniform(`${carpetMatch[1]}_wool`);

  // Chests are entity-rendered in vanilla; approximate with dedicated
  // chest atlas textures when available, and fall back to planks.
  if (id === "chest" || id === "trapped_chest") {
    const prefix = id === "trapped_chest" ? "trapped_chest" : "chest";
    const f = facing as "north" | "south" | "east" | "west";
    const front: FaceTextures = {
      top: `${prefix}_top`,
      bottom: `${prefix}_top`,
      north: `${prefix}_side`, south: `${prefix}_side`,
      east: `${prefix}_side`, west: `${prefix}_side`,
    };
    if (f === "north" || f === "south" || f === "east" || f === "west") {
      front[f] = `${prefix}_front`;
    } else {
      front.north = `${prefix}_front`;
    }
    return front;
  }
  if (id === "ender_chest") {
    const f = facing as "north" | "south" | "east" | "west";
    const front: FaceTextures = {
      top: "ender_chest_top", bottom: "ender_chest_top",
      north: "ender_chest_side", south: "ender_chest_side",
      east: "ender_chest_side", west: "ender_chest_side",
    };
    if (f === "north" || f === "south" || f === "east" || f === "west") {
      front[f] = "ender_chest_front";
    } else {
      front.north = "ender_chest_front";
    }
    return front;
  }

  // Shulker boxes — colored variants + uncolored. Vanilla stores side/top
  // separately per color; approximate by uniform texture.
  if (id === "shulker_box") {
    return uniform("shulker_box");
  }
  const shulker = id.match(/^(\w+)_shulker_box$/);
  if (shulker) {
    return uniform(`${shulker[1]}_shulker_box`);
  }

  // Barrel — top swaps to open texture based on `open` state.
  if (id === "barrel") {
    const open = state.open === "true";
    const top = open ? "barrel_top_open" : "barrel_top";
    // Barrel `facing` points along the axis of the lid.
    if (facing === "up" || !facing) {
      return all(top, "barrel_bottom", "barrel_side");
    }
    if (facing === "down") return all("barrel_bottom", top, "barrel_side");
    const f: FaceTextures = {
      top: "barrel_side", bottom: "barrel_side",
      north: "barrel_side", south: "barrel_side",
      east: "barrel_side", west: "barrel_side",
    };
    const opp = { north: "south", south: "north", east: "west", west: "east" } as const;
    f[facing as "north"|"south"|"east"|"west"] = top;
    f[opp[facing as "north"|"south"|"east"|"west"]] = "barrel_bottom";
    return f;
  }

  // Crafter — distinct top / bottom / side textures.
  if (id === "crafter") {
    const triggered = state.triggered === "true";
    const crafting = state.crafting === "true";
    const topTex = triggered ? "crafter_top_triggered" : "crafter_top";
    const northTex = crafting ? "crafter_north_crafting" : "crafter_north";
    return { top: topTex, bottom: "crafter_bottom",
             north: northTex, south: "crafter_south",
             east: "crafter_east", west: "crafter_west" };
  }

  // Wall torch reuses the torch texture.
  if (id === "wall_torch") return uniform("torch");
  if (id === "soul_wall_torch") return uniform("soul_torch");
  if (id === "redstone_wall_torch") return uniform("redstone_torch");

  if (id === "torch" || id === "soul_torch" || id === "redstone_torch") {
    return { ...uniform(id), transparent: true, cutout: true };
  }
  if (id === "end_rod" || id === "lightning_rod") {
    return { ...uniform(id), transparent: true, cutout: true };
  }
  if (id === "chain") {
    return { ...uniform("chain"), transparent: true, cutout: true };
  }
  if (id === "lantern" || id === "soul_lantern") {
    return { ...uniform(id), transparent: true, cutout: true };
  }

  // ── Panes & bars ─────────────────────────────────────────────────
  // Glass pane: side uses the matching glass texture, top/bottom uses the "_top" edge strip.
  if (id === "glass_pane") {
    return {
      top: "glass_pane_top", bottom: "glass_pane_top",
      north: "glass", south: "glass", east: "glass", west: "glass",
      transparent: true, cutout: true,
    };
  }
  const stainedPane = id.match(/^(\w+)_stained_glass_pane$/);
  if (stainedPane) {
    const color = stainedPane[1];
    return {
      top: `${color}_stained_glass_pane_top`, bottom: `${color}_stained_glass_pane_top`,
      north: `${color}_stained_glass`, south: `${color}_stained_glass`,
      east: `${color}_stained_glass`, west: `${color}_stained_glass`,
      transparent: true, cutout: true,
    };
  }
  if (id === "iron_bars") {
    return { ...uniform("iron_bars"), transparent: true, cutout: true };
  }

  // ── Doors & trapdoors ────────────────────────────────────────────
  // Doors have two halves; upper uses "<wood>_door_top", lower "<wood>_door_bottom".
  const doorMatch = id.match(/^(\w+)_door$/);
  if (doorMatch) {
    const wood = doorMatch[1];
    const half = state.half === "upper" ? "top" : "bottom";
    return { ...uniform(`${wood}_door_${half}`), transparent: true, cutout: true };
  }
  const trapMatch = id.match(/^(\w+)_trapdoor$/);
  if (trapMatch) {
    const wood = trapMatch[1];
    return { ...uniform(`${wood}_trapdoor`), transparent: true, cutout: true };
  }

  // ── Buttons & pressure plates use parent material texture ────────
  const btnMatch = id.match(/^(\w+)_button$/);
  if (btnMatch) {
    const parent = btnMatch[1];
    const map: Record<string, string> = {
      oak: "oak_planks", spruce: "spruce_planks", birch: "birch_planks",
      jungle: "jungle_planks", acacia: "acacia_planks", dark_oak: "dark_oak_planks",
      mangrove: "mangrove_planks", cherry: "cherry_planks", pale_oak: "pale_oak_planks",
      bamboo: "bamboo_planks", crimson: "crimson_planks", warped: "warped_planks",
      stone: "stone", polished_blackstone: "polished_blackstone",
    };
    return uniform(map[parent] || parent);
  }
  const plateMatch = id.match(/^(\w+)_pressure_plate$/);
  if (plateMatch) {
    const parent = plateMatch[1];
    const map: Record<string, string> = {
      oak: "oak_planks", spruce: "spruce_planks", birch: "birch_planks",
      jungle: "jungle_planks", acacia: "acacia_planks", dark_oak: "dark_oak_planks",
      mangrove: "mangrove_planks", cherry: "cherry_planks", pale_oak: "pale_oak_planks",
      bamboo: "bamboo_planks", crimson: "crimson_planks", warped: "warped_planks",
      stone: "stone", polished_blackstone: "polished_blackstone",
      light_weighted: "gold_block", heavy_weighted: "iron_block",
    };
    return uniform(map[parent] || parent);
  }

  // ── Signs & banners fall back to plank / wool textures ───────────
  // Match longest suffix first so "oak_wall_sign" → wood="oak".
  const signSuffixes = ["_wall_hanging_sign", "_hanging_sign", "_wall_sign", "_sign"] as const;
  for (const suf of signSuffixes) {
    if (id.endsWith(suf)) {
      const wood = id.slice(0, -suf.length);
      const planks = wood === "bamboo" ? "bamboo_planks" : `${wood}_planks`;
      return uniform(planks);
    }
  }
  if (id.endsWith("_wall_banner")) {
    return uniform(`${id.slice(0, -"_wall_banner".length)}_wool`);
  }
  if (id.endsWith("_banner")) {
    return uniform(`${id.slice(0, -"_banner".length)}_wool`);
  }

  // ── Fences & fence gates use plank textures for wooden variants ──
  const woodFence = id.match(/^(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo|crimson|warped)_(fence|fence_gate)$/);
  if (woodFence) {
    const wood = woodFence[1];
    const planks = wood === "bamboo" ? "bamboo_planks" : `${wood}_planks`;
    return uniform(planks);
  }
  if (id === "nether_brick_fence") {
    return uniform("nether_bricks");
  }

  // ── Walls use their parent block texture ─────────────────────────
  if (id.endsWith("_wall")) {
    const parent = id.replace(/_wall$/, "");
    // A few walls have non-standard parents.
    const map: Record<string, string> = {
      cobblestone: "cobblestone",
      mossy_cobblestone: "mossy_cobblestone",
      brick: "bricks",
      prismarine: "prismarine",
      red_sandstone: "red_sandstone",
      sandstone: "sandstone",
      granite: "granite",
      andesite: "andesite",
      diorite: "diorite",
      stone_brick: "stone_bricks",
      mossy_stone_brick: "mossy_stone_bricks",
      nether_brick: "nether_bricks",
      red_nether_brick: "red_nether_bricks",
      end_stone_brick: "end_stone_bricks",
      deepslate_brick: "deepslate_bricks",
      deepslate_tile: "deepslate_tiles",
      cobbled_deepslate: "cobbled_deepslate",
      polished_deepslate: "polished_deepslate",
      polished_blackstone: "polished_blackstone",
      polished_blackstone_brick: "polished_blackstone_bricks",
      blackstone: "blackstone",
      mud_brick: "mud_bricks",
      tuff: "tuff",
      polished_tuff: "polished_tuff",
      tuff_brick: "tuff_bricks",
      resin_brick: "resin_bricks",
    };
    return uniform(map[parent] || parent);
  }

  // Smooth stone slab uses smooth_stone for top/bottom and a dedicated side.
  if (id === "smooth_stone_slab") {
    return all("smooth_stone", "smooth_stone", "smooth_stone_slab_side");
  }

  // ── Functional / decorative blocks with distinct per-face textures ──
  if (id === "cake") {
    return {
      top: "cake_top", bottom: "cake_bottom",
      north: "cake_side", south: "cake_side", east: "cake_side", west: "cake_side",
    };
  }
  if (id === "cauldron" || id === "water_cauldron" || id === "lava_cauldron" || id === "powder_snow_cauldron") {
    return { top: "cauldron_top", bottom: "cauldron_bottom",
             north: "cauldron_side", south: "cauldron_side",
             east: "cauldron_side", west: "cauldron_side" };
  }
  if (id === "composter") {
    return { top: "composter_top", bottom: "composter_bottom",
             north: "composter_side", south: "composter_side",
             east: "composter_side", west: "composter_side" };
  }
  if (id === "anvil" || id === "chipped_anvil" || id === "damaged_anvil") {
    const topTex = id === "anvil" ? "anvil_top" : id === "chipped_anvil" ? "chipped_anvil_top" : "damaged_anvil_top";
    return { top: topTex, bottom: "anvil", north: "anvil", south: "anvil", east: "anvil", west: "anvil" };
  }
  if (id === "enchanting_table") {
    return { top: "enchanting_table_top", bottom: "enchanting_table_bottom",
             north: "enchanting_table_side", south: "enchanting_table_side",
             east: "enchanting_table_side", west: "enchanting_table_side" };
  }
  if (id === "brewing_stand") {
    return { ...uniform("brewing_stand_base"), transparent: true, cutout: true };
  }
  if (id === "campfire" || id === "soul_campfire") {
    return { top: `${id}_log_lit`, bottom: `${id}_log`,
             north: `${id}_log`, south: `${id}_log`, east: `${id}_log`, west: `${id}_log`,
             transparent: true, cutout: true };
  }
  if (id === "daylight_detector") {
    const inverted = state.inverted === "true";
    const topTex = inverted ? "daylight_detector_inverted_top" : "daylight_detector_top";
    return { top: topTex, bottom: "daylight_detector_side",
             north: "daylight_detector_side", south: "daylight_detector_side",
             east: "daylight_detector_side", west: "daylight_detector_side" };
  }
  if (id === "flower_pot" || id.startsWith("potted_")) {
    return uniform("flower_pot");
  }
  if (id === "lectern") {
    return { top: "lectern_top", bottom: "lectern_bottom",
             north: "lectern_sides", south: "lectern_sides",
             east: "lectern_sides", west: "lectern_sides" };
  }
  if (id === "grindstone") {
    return uniform("grindstone_round");
  }
  if (id === "bell") return uniform("bell_bottom");
  if (id === "beacon") {
    return { ...uniform("beacon"), transparent: true, cutout: true };
  }
  if (id === "conduit") {
    return { ...uniform("conduit"), transparent: true, cutout: true };
  }
  if (id === "end_portal_frame") {
    return { top: "end_portal_frame_top", bottom: "end_stone",
             north: "end_portal_frame_side", south: "end_portal_frame_side",
             east: "end_portal_frame_side", west: "end_portal_frame_side" };
  }
  if (id === "decorated_pot") {
    return uniform("decorated_pot_side");
  }
  if (id === "turtle_egg") {
    return { ...uniform("turtle_egg"), transparent: true, cutout: true };
  }
  if (id === "sea_pickle") {
    return { ...uniform("sea_pickle"), transparent: true, cutout: true };
  }
  if (id === "candle") {
    return { ...uniform("candle"), transparent: true, cutout: true };
  }
  const candleColor = id.match(/^(\w+)_candle$/);
  if (candleColor) {
    return { ...uniform(`${candleColor[1]}_candle`), transparent: true, cutout: true };
  }
  if (id === "chorus_plant") return uniform("chorus_plant");
  if (id === "chorus_flower") return uniform("chorus_flower");
  if (id === "amethyst_cluster" || id === "large_amethyst_bud" ||
      id === "medium_amethyst_bud" || id === "small_amethyst_bud") {
    return { ...uniform(id), transparent: true, cutout: true };
  }

  // ── Slabs & stairs → resolve to the parent block's faces ─────────
  // Handles wooden variants (planks), stone variants, sandstone, etc.
  const slabOrStair = id.match(/^(.+)_(slab|stairs)$/);
  if (slabOrStair) {
    const parent = slabOrStair[1];
    const woodPlanks = new Set([
      "oak", "spruce", "birch", "jungle", "acacia", "dark_oak",
      "mangrove", "cherry", "pale_oak", "bamboo", "crimson", "warped",
    ]);
    // Named remaps where the slab/stair parent differs from the block name.
    const remap: Record<string, string> = {
      brick: "bricks",
      stone_brick: "stone_bricks",
      mossy_stone_brick: "mossy_stone_bricks",
      nether_brick: "nether_bricks",
      red_nether_brick: "red_nether_bricks",
      end_stone_brick: "end_stone_bricks",
      deepslate_brick: "deepslate_bricks",
      deepslate_tile: "deepslate_tiles",
      polished_blackstone_brick: "polished_blackstone_bricks",
      mud_brick: "mud_bricks",
      tuff_brick: "tuff_bricks",
      resin_brick: "resin_bricks",
    };
    let parentBlock = remap[parent] || parent;
    if (woodPlanks.has(parent)) parentBlock = `${parent}_planks`;
    if (parent === "bamboo_mosaic") parentBlock = "bamboo_mosaic";
    if (parent === "petrified_oak") parentBlock = "oak_planks";
    if (parent === "cut_copper" || parent.endsWith("_cut_copper")) parentBlock = parent;
    // Delegate to resolveFaces so directional blocks (log-based, sandstone) get correct top/side.
    return resolveFaces(parentBlock);
  }


  // Magma block lives under a different name in the asset set.
  if (id === "magma_block" || id === "magma") return uniform("magma");

  if (id.endsWith("_leaves")) {
    const f = uniform(id);
    f.tint = LEAVES_TINT;
    f.transparent = true;
    f.cutout = true;
    return f;
  }

  const logMatch = id.match(/^(stripped_)?(\w+)_log$/) || id.match(/^(stripped_)?(\w+)_wood$/);
  if (logMatch) {
    const stripped = logMatch[1] || "";
    const wood = logMatch[2];
    const side = `${stripped}${wood}_log`;
    const top = `${stripped}${wood}_log_top`;
    return all(top, top, side);
  }

  if (id === "sandstone" || id === "red_sandstone") {
    return all(`${id}_top`, `${id}_bottom`, id);
  }
  if (id === "smooth_sandstone" || id === "smooth_red_sandstone") {
    const base = id.replace("smooth_", "");
    return uniform(`${base}_top`);
  }

  if (id === "furnace") return all("furnace_top", "furnace_top", "furnace_side");
  if (id === "blast_furnace") return all("blast_furnace_top", "blast_furnace_top", "blast_furnace_side");
  if (id === "smoker") return all("smoker_top", "smoker_top", "smoker_side");
  if (id === "crafting_table") return all("crafting_table_top", "oak_planks", "crafting_table_side");
  if (id === "tnt") return all("tnt_top", "tnt_bottom", "tnt_side");
  if (id === "bookshelf") return all("oak_planks", "oak_planks", "bookshelf");
  if (id === "jukebox") return all("jukebox_top", "note_block", "note_block");

  if (id === "quartz_pillar") return all("quartz_pillar_top", "quartz_pillar_top", "quartz_pillar");
  if (id === "hay_block") return all("hay_block_top", "hay_block_top", "hay_block_side");
  if (id === "bone_block") return all("bone_block_top", "bone_block_top", "bone_block_side");
  if (id === "purpur_pillar") return all("purpur_pillar_top", "purpur_pillar_top", "purpur_pillar");
  if (id === "basalt" || id === "polished_basalt") {
    return all(`${id}_top`, `${id}_top`, `${id}_side`);
  }

  if (
    id === "glass" ||
    id.endsWith("_stained_glass") ||
    id === "ice" ||
    id === "slime_block" ||
    id === "honey_block"
  ) {
    const f = uniform(id);
    f.transparent = true;
    f.cutout = id === "glass" || id.endsWith("_stained_glass");
    return f;
  }

  return uniform(id);
}

const cache = new Map<string, Promise<THREE.Texture | null>>();
let placeholderTex: THREE.Texture | null = null;

// ── Texture-load event subscription ───────────────────────────────────
type LoadListener = (info: { name: string; ok: boolean }) => void;
const listeners = new Set<LoadListener>();
export function onTextureLoad(fn: LoadListener) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit(name: string, ok: boolean) {
  listeners.forEach((l) => {
    try { l({ name, ok }); } catch { /* ignore */ }
  });
}

function configurePixelTexture(tex: THREE.Texture) {
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
}

function makePlaceholderDataUrl(): string {
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const cell = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0;
      ctx.fillStyle = cell ? "#000000" : "#f800f8";
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c.toDataURL("image/png");
}

function getPlaceholder(): THREE.Texture {
  if (placeholderTex) return placeholderTex;
  const loader = new THREE.TextureLoader();
  loader.crossOrigin = "anonymous";
  const tex = loader.load(makePlaceholderDataUrl());
  configurePixelTexture(tex);
  placeholderTex = tex;
  return tex;
}

function loadFromUrl(url: string): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.crossOrigin = "anonymous";
    loader.load(
      url,
      (tex) => {
        configurePixelTexture(tex);
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  });
}

export function loadBlockTexture(name: string): Promise<THREE.Texture | null> {
  const key = `block:${name}`;
  let p = cache.get(key);
  if (p) return p;

  p = (async () => {
    const primary = await loadFromUrl(`${PRIMARY_BASE}/${name}.png`);
    if (primary) { emit(name, true); void setupAnimatedTexture(name, primary); return primary; }
    const fallback = await loadFromUrl(`${FALLBACK_BASE}/${name}.png`);
    if (!fallback) console.warn(`[textures] missing block texture: ${name}`);
    if (fallback) void setupAnimatedTexture(name, fallback);
    emit(name, !!fallback);
    return fallback;
  })();
  cache.set(key, p);
  return p;
}

/** BoxGeometry material order: +x, -x, +y, -y, +z, -z */
export async function buildBlockMaterials(blockId: string): Promise<THREE.Material[]> {
  const faces = resolveFaces(blockId);
  const order: Array<keyof Pick<FaceTextures, "east" | "west" | "top" | "bottom" | "south" | "north">> = [
    "east", "west", "top", "bottom", "south", "north",
  ];

  const mats = await Promise.all(
    order.map(async (faceKey) => {
      const name = faces[faceKey] as string;
      const tex = (await loadBlockTexture(name)) || getPlaceholder();
      const tinted = faces.tint && (!faces.tintFaces || faces.tintFaces.includes(faceKey));
      const color = tinted ? new THREE.Color(faces.tint!) : new THREE.Color(0xffffff);
      return new THREE.MeshLambertMaterial({
        map: tex,
        color,
        transparent: !!faces.transparent,
        alphaTest: faces.cutout ? 0.5 : 0,
        depthWrite: faces.transparent && !faces.cutout ? false : true,
      });
    })
  );

  return mats;
}

export function isTransparentBlock(blockId: string): boolean {
  return !!resolveFaces(blockId).transparent;
}
