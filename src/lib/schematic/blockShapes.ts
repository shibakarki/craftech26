import type { FaceTextures } from "./textures";
import { resolveFaces, parseBlockState } from "./textures";

/** A single box part of a block, in unit-cube space [0..1]. */
export interface BlockPart {
  /** size on x,y,z (each 0..1) */
  size: [number, number, number];
  /** offset of the part's MIN corner from cell origin (each 0..1) */
  offset: [number, number, number];
  /** y-axis rotation in radians (around part center). Used for orienting torches etc. */
  rotY?: number;
  faces: FaceTextures;
  /** rendered as a billboard cross (e.g. flowers, saplings) */
  cross?: boolean;
}

function clean(id: string): string {
  return id.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
}

/** Returns one or more box parts that approximate the block's collision/visual shape. */
export function resolveBlockShape(blockId: string): BlockPart[] {
  const id = clean(blockId);
  const faces = resolveFaces(blockId);
  const state = parseBlockState(blockId);
  const facing = state.facing as "north" | "south" | "east" | "west" | "up" | "down" | undefined;
  const face = state.face as "floor" | "wall" | "ceiling" | undefined;

  // HOPPER — wide rim + narrow stem.
  if (id === "hopper") {
    const rim: BlockPart = { size: [1, 0.25, 1], offset: [0, 0.625, 0], faces };
    if (!facing || facing === "down") {
      return [rim, { size: [0.375, 0.625, 0.375], offset: [0.3125, 0, 0.3125], faces }];
    }
    // Sideways stem
    const stem: BlockPart = { size: [0.25, 0.375, 0.25], offset: [0.375, 0.25, 0.375], faces };
    return [rim, stem];
  }

  // REDSTONE WIRE — flat dust on the floor.
  if (id === "redstone_wire") {
    return [{
      size: [1, 0.03125, 1], offset: [0, 0, 0],
      faces: { ...faces, top: "redstone_dust_dot", bottom: "redstone_dust_dot",
        north: "redstone_dust_dot", south: "redstone_dust_dot", east: "redstone_dust_dot", west: "redstone_dust_dot",
        tint: "#cc0000", transparent: true, cutout: true },
    }];
  }

  // RAILS — flat 1/16th plate on the floor.
  if (id === "rail" || id === "powered_rail" || id === "detector_rail" || id === "activator_rail") {
    return [{
      size: [1, 0.0625, 1], offset: [0, 0.001, 0],
      faces: { ...faces, transparent: true, cutout: true },
    }];
  }

  // TRIPWIRE — almost flat string.
  if (id === "tripwire") {
    return [{
      size: [1, 0.09375, 1], offset: [0, 0.03125, 0],
      faces: { ...faces, transparent: true, cutout: true },
    }];
  }

  // TRIPWIRE HOOK — small plate on the wall.
  if (id === "tripwire_hook") {
    const f = facing || "north";
    if (f === "north") return [{ size: [0.5, 0.5, 0.125], offset: [0.25, 0.375, 0], faces }];
    if (f === "south") return [{ size: [0.5, 0.5, 0.125], offset: [0.25, 0.375, 0.875], faces }];
    if (f === "west")  return [{ size: [0.125, 0.5, 0.5], offset: [0, 0.375, 0.25], faces }];
    if (f === "east")  return [{ size: [0.125, 0.5, 0.5], offset: [0.875, 0.375, 0.25], faces }];
  }

  // REPEATER / COMPARATOR — flat 2px-tall plate.
  if (id === "repeater" || id === "comparator") {
    return [{ size: [1, 0.125, 1], offset: [0, 0, 0], faces }];
  }

  // LEVER — small base + stick.
  if (id === "lever") {
    const base: BlockPart = { size: [0.375, 0.1875, 0.25], offset: [0.3125, 0, 0.375], faces };
    const stick: BlockPart = { size: [0.125, 0.375, 0.125], offset: [0.4375, 0.1875, 0.4375], faces };
    if (face === "ceiling") {
      return [
        { size: [0.375, 0.1875, 0.25], offset: [0.3125, 0.8125, 0.375], faces },
        { size: [0.125, 0.375, 0.125], offset: [0.4375, 0.4375, 0.4375], faces },
      ];
    }
    return [base, stick];
  }

  // SLABS — half-height. We don't have block-state info, so render bottom slab.
  if (id.endsWith("_slab")) {
    return [{ size: [1, 0.5, 1], offset: [0, 0, 0], faces }];
  }

  // STAIRS — approximate as bottom slab + half top step on +z side.
  if (id.endsWith("_stairs")) {
    return [
      { size: [1, 0.5, 1], offset: [0, 0, 0], faces },
      { size: [1, 0.5, 0.5], offset: [0, 0.5, 0.5], faces },
    ];
  }

  // CARPETS, SNOW LAYERS, PRESSURE PLATES — very thin slab.
  if (id.endsWith("_carpet") || id === "moss_carpet" || id === "snow") {
    return [{ size: [1, 0.0625, 1], offset: [0, 0, 0], faces }];
  }
  if (id.endsWith("_pressure_plate")) {
    return [{ size: [0.875, 0.0625, 0.875], offset: [0.0625, 0, 0.0625], faces }];
  }

  // BUTTONS — small nub on the floor (no rotation info available).
  if (id.endsWith("_button")) {
    // Default floor button.
    if (!face || face === "floor") {
      return [{ size: [0.375, 0.125, 0.25], offset: [0.3125, 0, 0.375], faces }];
    }
    if (face === "ceiling") {
      return [{ size: [0.375, 0.125, 0.25], offset: [0.3125, 0.875, 0.375], faces }];
    }
    // Wall button — attach to the side it faces.
    const f = facing || "north";
    if (f === "north") return [{ size: [0.375, 0.25, 0.125], offset: [0.3125, 0.375, 0], faces }];
    if (f === "south") return [{ size: [0.375, 0.25, 0.125], offset: [0.3125, 0.375, 0.875], faces }];
    if (f === "west") return [{ size: [0.125, 0.25, 0.375], offset: [0, 0.375, 0.3125], faces }];
    if (f === "east") return [{ size: [0.125, 0.25, 0.375], offset: [0.875, 0.375, 0.3125], faces }];
  }

  // TORCHES — slim lightweight stick.
  if (id === "torch" || id === "soul_torch" || id === "redstone_torch") {
    return [{ size: [0.125, 0.625, 0.125], offset: [0.4375, 0, 0.4375],
              faces: { ...faces, transparent: true, cutout: true } }];
  }

  // WALL TORCHES — slim stick attached to a side wall.
  if (id === "wall_torch" || id === "soul_wall_torch" || id === "redstone_wall_torch") {
    const f = facing || "north";
    const cutFaces = { ...faces, transparent: true, cutout: true };
    // "facing" points away from the wall (vanilla convention).
    if (f === "north") return [{ size: [0.125, 0.625, 0.125], offset: [0.4375, 0.1875, 0.0625], faces: cutFaces }];
    if (f === "south") return [{ size: [0.125, 0.625, 0.125], offset: [0.4375, 0.1875, 0.8125], faces: cutFaces }];
    if (f === "west")  return [{ size: [0.125, 0.625, 0.125], offset: [0.0625, 0.1875, 0.4375], faces: cutFaces }];
    if (f === "east")  return [{ size: [0.125, 0.625, 0.125], offset: [0.8125, 0.1875, 0.4375], faces: cutFaces }];
  }

  // ── PANES & IRON BARS ───────────────────────────────────────────
  // 2px-thick post + arms toward any connected side. Default: N-S bar
  // (matches the inventory-held pose) when no connection state is set.
  if (id === "iron_bars" || id === "glass_pane" || id.endsWith("_stained_glass_pane")) {
    const cutFaces = { ...faces, transparent: true, cutout: true };
    const parts: BlockPart[] = [
      { size: [0.125, 1, 0.125], offset: [0.4375, 0, 0.4375], faces: cutFaces },
    ];
    const anyConn = state.north || state.south || state.east || state.west;
    const conn = {
      north: anyConn ? state.north === "true" : true,
      south: anyConn ? state.south === "true" : true,
      east:  anyConn ? state.east  === "true" : false,
      west:  anyConn ? state.west  === "true" : false,
    };
    if (conn.north) parts.push({ size: [0.125, 1, 0.4375], offset: [0.4375, 0, 0], faces: cutFaces });
    if (conn.south) parts.push({ size: [0.125, 1, 0.4375], offset: [0.4375, 0, 0.5625], faces: cutFaces });
    if (conn.west)  parts.push({ size: [0.4375, 1, 0.125], offset: [0, 0, 0.4375], faces: cutFaces });
    if (conn.east)  parts.push({ size: [0.4375, 1, 0.125], offset: [0.5625, 0, 0.4375], faces: cutFaces });
    return parts;
  }

  // ── FENCES ──────────────────────────────────────────────────────
  if (id.endsWith("_fence")) {
    const parts: BlockPart[] = [
      { size: [0.25, 1, 0.25], offset: [0.375, 0, 0.375], faces },
    ];
    if (state.north === "true") {
      parts.push({ size: [0.125, 0.3125, 0.375], offset: [0.4375, 0.375, 0], faces });
      parts.push({ size: [0.125, 0.3125, 0.375], offset: [0.4375, 0.75, 0], faces });
    }
    if (state.south === "true") {
      parts.push({ size: [0.125, 0.3125, 0.375], offset: [0.4375, 0.375, 0.625], faces });
      parts.push({ size: [0.125, 0.3125, 0.375], offset: [0.4375, 0.75, 0.625], faces });
    }
    if (state.west === "true") {
      parts.push({ size: [0.375, 0.3125, 0.125], offset: [0, 0.375, 0.4375], faces });
      parts.push({ size: [0.375, 0.3125, 0.125], offset: [0, 0.75, 0.4375], faces });
    }
    if (state.east === "true") {
      parts.push({ size: [0.375, 0.3125, 0.125], offset: [0.625, 0.375, 0.4375], faces });
      parts.push({ size: [0.375, 0.3125, 0.125], offset: [0.625, 0.75, 0.4375], faces });
    }
    return parts;
  }

  // ── WALLS ───────────────────────────────────────────────────────
  if (id.endsWith("_wall")) {
    const parts: BlockPart[] = [];
    const up = state.up ? state.up === "true" : true;
    if (up) parts.push({ size: [0.5, 1, 0.5], offset: [0.25, 0, 0.25], faces });
    const arm = (side: "north" | "south" | "east" | "west") => {
      const v = state[side] || "none";
      if (v === "none") return;
      const h = v === "tall" ? 1.0 : 0.875;
      if (side === "north") parts.push({ size: [0.375, h, 0.3125], offset: [0.3125, 0, 0], faces });
      if (side === "south") parts.push({ size: [0.375, h, 0.3125], offset: [0.3125, 0, 0.6875], faces });
      if (side === "west")  parts.push({ size: [0.3125, h, 0.375], offset: [0, 0, 0.3125], faces });
      if (side === "east")  parts.push({ size: [0.3125, h, 0.375], offset: [0.6875, 0, 0.3125], faces });
    };
    arm("north"); arm("south"); arm("east"); arm("west");
    if (parts.length === 0) {
      parts.push({ size: [0.5, 1, 0.5], offset: [0.25, 0, 0.25], faces });
    }
    return parts;
  }

  // ── FENCE GATES ─────────────────────────────────────────────────
  if (id.endsWith("_fence_gate")) {
    const open = state.open === "true";
    // Closed gate spans perpendicular to `facing`.
    const axisX = facing === "north" || facing === "south";
    const parts: BlockPart[] = [];
    if (open) {
      if (axisX) {
        parts.push({ size: [0.125, 1, 0.125], offset: [0,     0, 0.4375], faces });
        parts.push({ size: [0.125, 1, 0.125], offset: [0.875, 0, 0.4375], faces });
      } else {
        parts.push({ size: [0.125, 1, 0.125], offset: [0.4375, 0, 0], faces });
        parts.push({ size: [0.125, 1, 0.125], offset: [0.4375, 0, 0.875], faces });
      }
      return parts;
    }
    if (axisX) {
      parts.push({ size: [0.125, 1, 0.125], offset: [0,     0, 0.4375], faces });
      parts.push({ size: [0.125, 1, 0.125], offset: [0.875, 0, 0.4375], faces });
      parts.push({ size: [1, 0.1875, 0.125], offset: [0, 0.3125, 0.4375], faces });
      parts.push({ size: [1, 0.1875, 0.125], offset: [0, 0.625,  0.4375], faces });
    } else {
      parts.push({ size: [0.125, 1, 0.125], offset: [0.4375, 0, 0], faces });
      parts.push({ size: [0.125, 1, 0.125], offset: [0.4375, 0, 0.875], faces });
      parts.push({ size: [0.125, 0.1875, 1], offset: [0.4375, 0.3125, 0], faces });
      parts.push({ size: [0.125, 0.1875, 1], offset: [0.4375, 0.625,  0], faces });
    }
    return parts;
  }

  // CHAINS — slim vertical rod, supports axis x/y/z.
  if (id === "chain") {
    const axis = (state.axis as string) || "y";
    const cutFaces = { ...faces, transparent: true, cutout: true };
    if (axis === "x") return [{ size: [1, 0.125, 0.125], offset: [0, 0.4375, 0.4375], faces: cutFaces }];
    if (axis === "z") return [{ size: [0.125, 0.125, 1], offset: [0.4375, 0.4375, 0], faces: cutFaces }];
    return [{ size: [0.125, 1, 0.125], offset: [0.4375, 0, 0.4375], faces: cutFaces }];
  }

  // END ROD / LIGHTNING ROD — slim rod oriented by facing.
  if (id === "end_rod" || id === "lightning_rod") {
    const f = facing || "up";
    const cutFaces = { ...faces, transparent: true, cutout: true };
    if (f === "up" || f === "down")
      return [{ size: [0.125, 1, 0.125], offset: [0.4375, 0, 0.4375], faces: cutFaces }];
    if (f === "north" || f === "south")
      return [{ size: [0.125, 0.125, 1], offset: [0.4375, 0.4375, 0], faces: cutFaces }];
    return [{ size: [1, 0.125, 0.125], offset: [0, 0.4375, 0.4375], faces: cutFaces }];
  }

  // LANTERN / SOUL LANTERN — hanging or floor variant.
  if (id === "lantern" || id === "soul_lantern") {
    const hanging = state.hanging === "true";
    const cutFaces = { ...faces, transparent: true, cutout: true };
    const y = hanging ? 0.125 : 0;
    return [{ size: [0.375, 0.5625, 0.375], offset: [0.3125, y, 0.3125], faces: cutFaces }];
  }

  // TRAPDOORS — thin slab on the floor (closed-bottom approximation).
  if (id.endsWith("_trapdoor")) {
    return [{ size: [1, 0.1875, 1], offset: [0, 0, 0], faces }];
  }

  // DOORS — thin upright slab on -z.
  if (id.endsWith("_door")) {
    return [{ size: [1, 1, 0.1875], offset: [0, 0, 0], faces }];
  }

  // FLOWERS, SAPLINGS, GRASS, FERN, etc. — rendered as a billboard cross.
  const crossPlants = new Set([
    "dandelion", "poppy", "blue_orchid", "allium", "azure_bluet", "red_tulip",
    "orange_tulip", "white_tulip", "pink_tulip", "oxeye_daisy", "cornflower",
    "lily_of_the_valley", "wither_rose", "torchflower", "grass", "short_grass",
    "fern", "tall_grass", "large_fern", "dead_bush", "sweet_berry_bush",
    "oak_sapling", "spruce_sapling", "birch_sapling", "jungle_sapling",
    "acacia_sapling", "dark_oak_sapling", "cherry_sapling", "mangrove_propagule",
  ]);
  if (crossPlants.has(id)) {
    return [{ size: [1, 1, 1], offset: [0, 0, 0], faces, cross: true }];
  }

  // FARMLAND, DIRT_PATH — slightly shorter (top "y" surface).
  if (id === "farmland" || id === "dirt_path") {
    return [{ size: [1, 0.9375, 1], offset: [0, 0, 0], faces }];
  }

  // CAULDRON / COMPOSTER / generic non-listed: treat as full cube.
  return [{ size: [1, 1, 1], offset: [0, 0, 0], faces }];
}

/** Quick check used for culling neighbours: does this block fully fill the cell? */
export function isFullCubeBlock(blockId: string): boolean {
  const parts = resolveBlockShape(blockId);
  if (parts.length !== 1) return false;
  const p = parts[0];
  return (
    !p.cross &&
    p.size[0] === 1 && p.size[1] === 1 && p.size[2] === 1 &&
    p.offset[0] === 0 && p.offset[1] === 0 && p.offset[2] === 0 &&
    !p.faces.transparent
  );
}