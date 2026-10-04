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

  // HOPPER — vanilla geometry: 6px bowl rim, 8x6x8 funnel, 4x4x4 spout.
  if (id === "hopper") {
    const out = { ...faces, top: "hopper_outside" };
    const parts: BlockPart[] = [
      { size: [1, 0.375, 1], offset: [0, 0.625, 0], faces },
      { size: [0.5, 0.375, 0.5], offset: [0.25, 0.25, 0.25], faces: out },
    ];
    const s = 0.25;
    switch (facing) {
      case "north": parts.push({ size: [s, s, s], offset: [0.375, 0.25, 0], faces: out }); break;
      case "south": parts.push({ size: [s, s, s], offset: [0.375, 0.25, 0.75], faces: out }); break;
      case "west": parts.push({ size: [s, s, s], offset: [0, 0.25, 0.375], faces: out }); break;
      case "east": parts.push({ size: [s, s, s], offset: [0.75, 0.25, 0.375], faces: out }); break;
      default: parts.push({ size: [s, s, s], offset: [0.375, 0, 0.375], faces: out });
    }
    return parts;
  }

  // PISTONS — extended base is 12px deep; head is a 4px plate + arm.
  if ((id === "piston" || id === "sticky_piston") && state.extended === "true") {
    return [directionalBox([0, 0, 4], [16, 16, 16], facing, { ...faces, ...frontFace(facing, "piston_inner") })];
  }
  if (id === "piston_head") {
    const plateTex = state.type === "sticky" ? "piston_top_sticky" : "piston_top";
    const plate = uniformFaces(plateTex);
    const arm = { ...uniformFaces("piston_side") };
    const short = state.short === "true";
    return [
      directionalBox([0, 0, 0], [16, 16, 4], facing, plate),
      directionalBox([6, 6, 4], [10, 10, short ? 16 : 16], facing, arm),
    ];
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

  // SLABS — bottom / top / double per block state.
  if (id.endsWith("_slab")) {
    const type = state.type || "bottom";
    if (type === "double") {
      return [{ size: [1, 1, 1], offset: [0, 0, 0], faces }];
    }
    const y = type === "top" ? 0.5 : 0;
    return [{ size: [1, 0.5, 1], offset: [0, y, 0], faces }];
  }

  // STAIRS — bottom/top base slab + step boxes determined by facing + shape.
  if (id.endsWith("_stairs")) {
    const half = state.half === "top" ? "top" : "bottom";
    const shape = (state.shape as string) || "straight";
    const f = (facing || "north") as "north" | "south" | "east" | "west";

    // Base slab (opposite side from the step).
    const baseY = half === "top" ? 0.5 : 0;
    const parts: BlockPart[] = [
      { size: [1, 0.5, 1], offset: [0, baseY, 0], faces },
    ];

    // Determine which of the 4 top-half quadrants (in XZ) the step occupies.
    // Quadrants: nw=[0..0.5,0..0.5], ne=[0.5..1,0..0.5], sw=[0..0.5,0.5..1], se=[0.5..1,0.5..1]
    // Straight stairs facing=<dir> cover the two quadrants on that side.
    const dirQuads: Record<string, [string, string]> = {
      north: ["nw", "ne"],
      south: ["sw", "se"],
      west:  ["nw", "sw"],
      east:  ["ne", "se"],
    };
    const [qa, qb] = dirQuads[f];

    // "left"/"right" relative to facing.
    const leftDir: Record<string, "north" | "south" | "east" | "west"> = {
      north: "west", south: "east", east: "north", west: "south",
    };
    const rightDir: Record<string, "north" | "south" | "east" | "west"> = {
      north: "east", south: "west", east: "south", west: "north",
    };
    const oppDir: Record<string, "north" | "south" | "east" | "west"> = {
      north: "south", south: "north", east: "west", west: "east",
    };

    // A quadrant identified by two perpendicular directions.
    const quadAt = (a: string, b: string): string => {
      const has = (d: string) => a === d || b === d;
      if (has("north") && has("west")) return "nw";
      if (has("north") && has("east")) return "ne";
      if (has("south") && has("west")) return "sw";
      return "se";
    };

    let quads: string[];
    if (shape === "outer_left") {
      quads = [quadAt(f, leftDir[f])];
    } else if (shape === "outer_right") {
      quads = [quadAt(f, rightDir[f])];
    } else if (shape === "inner_left") {
      // Straight quads + extra back-left quadrant.
      quads = [qa, qb, quadAt(oppDir[f], leftDir[f])];
    } else if (shape === "inner_right") {
      quads = [qa, qb, quadAt(oppDir[f], rightDir[f])];
    } else {
      quads = [qa, qb];
    }

    const stepY = half === "top" ? 0 : 0.5; // step sits opposite the base slab
    const quadOffset: Record<string, [number, number]> = {
      nw: [0, 0], ne: [0.5, 0], sw: [0, 0.5], se: [0.5, 0.5],
    };
    for (const q of quads) {
      const [ox, oz] = quadOffset[q];
      parts.push({ size: [0.5, 0.5, 0.5], offset: [ox, stepY, oz], faces });
    }
    return parts;
  }

  // CARPETS, SNOW LAYERS — very thin slab.
  if (id.endsWith("_carpet") || id === "moss_carpet" || id === "snow") {
    return [{ size: [1, 0.0625, 1], offset: [0, 0, 0], faces }];
  }

  // PRESSURE PLATES — 1/16 tall when unpressed, 1/32 when pressed.
  if (id.endsWith("_pressure_plate")) {
    const pressed = state.powered === "true";
    const h = pressed ? 0.03125 : 0.0625;
    return [{ size: [0.875, h, 0.875], offset: [0.0625, 0, 0.0625], faces }];
  }

  // BUTTONS — depth 2px when unpressed, 1px when pressed.
  if (id.endsWith("_button")) {
    const pressed = state.powered === "true";
    const d = pressed ? 0.0625 : 0.125;
    if (!face || face === "floor") {
      return [{ size: [0.375, d, 0.25], offset: [0.3125, 0, 0.375], faces }];
    }
    if (face === "ceiling") {
      return [{ size: [0.375, d, 0.25], offset: [0.3125, 1 - d, 0.375], faces }];
    }
    // Wall button — "facing" points away from the wall.
    const f = facing || "north";
    if (f === "north") return [{ size: [0.375, 0.25, d], offset: [0.3125, 0.375, 0], faces }];
    if (f === "south") return [{ size: [0.375, 0.25, d], offset: [0.3125, 0.375, 1 - d], faces }];
    if (f === "west")  return [{ size: [d, 0.25, 0.375], offset: [0, 0.375, 0.3125], faces }];
    if (f === "east")  return [{ size: [d, 0.25, 0.375], offset: [1 - d, 0.375, 0.3125], faces }];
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

  // TRAPDOORS — 3px thick; open→attached to wall side, closed→top/bottom half.
  if (id.endsWith("_trapdoor")) {
    const cutFaces = { ...faces, transparent: true, cutout: true };
    const open = state.open === "true";
    const half = state.half === "top" ? "top" : "bottom";
    const t = 0.1875;
    if (open) {
      const f = facing || "north";
      // In vanilla, "facing" of a trapdoor is the direction it hangs away from.
      if (f === "north") return [{ size: [1, 1, t], offset: [0, 0, 1 - t], faces: cutFaces }];
      if (f === "south") return [{ size: [1, 1, t], offset: [0, 0, 0], faces: cutFaces }];
      if (f === "west")  return [{ size: [t, 1, 1], offset: [1 - t, 0, 0], faces: cutFaces }];
      if (f === "east")  return [{ size: [t, 1, 1], offset: [0, 0, 0], faces: cutFaces }];
    }
    const y = half === "top" ? 1 - t : 0;
    return [{ size: [1, t, 1], offset: [0, y, 0], faces: cutFaces }];
  }

  // DOORS — 3px slab hinged on one edge, offset per facing + hinge.
  if (id.endsWith("_door")) {
    const cutFaces = { ...faces, transparent: true, cutout: true };
    const t = 0.1875;
    const open = state.open === "true";
    const hinge = (state.hinge as string) || "left";
    const f = facing || "north";
    // Closed door sits on the negative side relative to facing.
    // Open door pivots 90°; approximate by placing it along the perpendicular axis
    // on the hinge side.
    if (!open) {
      if (f === "north") return [{ size: [1, 1, t], offset: [0, 0, 0], faces: cutFaces }];
      if (f === "south") return [{ size: [1, 1, t], offset: [0, 0, 1 - t], faces: cutFaces }];
      if (f === "west")  return [{ size: [t, 1, 1], offset: [0, 0, 0], faces: cutFaces }];
      if (f === "east")  return [{ size: [t, 1, 1], offset: [1 - t, 0, 0], faces: cutFaces }];
    } else {
      // Open: swap axis; hinge side determines which wall it swings to.
      if (f === "north") return hinge === "left"
        ? [{ size: [t, 1, 1], offset: [0, 0, 0], faces: cutFaces }]
        : [{ size: [t, 1, 1], offset: [1 - t, 0, 0], faces: cutFaces }];
      if (f === "south") return hinge === "left"
        ? [{ size: [t, 1, 1], offset: [1 - t, 0, 0], faces: cutFaces }]
        : [{ size: [t, 1, 1], offset: [0, 0, 0], faces: cutFaces }];
      if (f === "west")  return hinge === "left"
        ? [{ size: [1, 1, t], offset: [0, 0, 1 - t], faces: cutFaces }]
        : [{ size: [1, 1, t], offset: [0, 0, 0], faces: cutFaces }];
      if (f === "east")  return hinge === "left"
        ? [{ size: [1, 1, t], offset: [0, 0, 0], faces: cutFaces }]
        : [{ size: [1, 1, t], offset: [0, 0, 1 - t], faces: cutFaces }];
    }
  }

  // ── SIGNS ───────────────────────────────────────────────────────
  // Standing sign: thin panel on top of a post.
  if (/^\w+_sign$/.test(id) && !id.endsWith("_wall_sign") && !id.endsWith("_hanging_sign")) {
    return [
      { size: [0.125, 0.5625, 0.125], offset: [0.4375, 0, 0.4375], faces },
      { size: [1, 0.5, 0.125], offset: [0, 0.4375, 0.4375], faces },
    ];
  }
  // Wall sign: 1/8-thick panel attached to the wall side by `facing`.
  if (/^\w+_wall_sign$/.test(id) && !id.endsWith("_wall_hanging_sign")) {
    const t = 0.125;
    const f = facing || "north";
    if (f === "north") return [{ size: [1, 0.5, t], offset: [0, 0.25, 0], faces }];
    if (f === "south") return [{ size: [1, 0.5, t], offset: [0, 0.25, 1 - t], faces }];
    if (f === "west")  return [{ size: [t, 0.5, 1], offset: [0, 0.25, 0], faces }];
    if (f === "east")  return [{ size: [t, 0.5, 1], offset: [1 - t, 0.25, 0], faces }];
  }
  // Hanging sign: top bar + suspended panel.
  if (/^\w+_hanging_sign$/.test(id) && !id.endsWith("_wall_hanging_sign")) {
    return [
      { size: [1, 0.125, 0.125], offset: [0, 0.875, 0.4375], faces },
      { size: [0.625, 0.625, 0.125], offset: [0.1875, 0.1875, 0.4375], faces },
    ];
  }
  // Wall hanging sign: bar attached to wall + panel below.
  if (/^\w+_wall_hanging_sign$/.test(id)) {
    const f = facing || "north";
    const axisX = f === "north" || f === "south";
    return [
      axisX
        ? { size: [1, 0.125, 0.5], offset: [0, 0.875, 0.25], faces }
        : { size: [0.5, 0.125, 1], offset: [0.25, 0.875, 0], faces },
      axisX
        ? { size: [1, 0.625, 0.125], offset: [0, 0.1875, 0.4375], faces }
        : { size: [0.125, 0.625, 1], offset: [0.4375, 0.1875, 0], faces },
    ];
  }

  // ── BANNERS ─────────────────────────────────────────────────────
  // Standing banner: tall thin panel with a short post.
  if (/^\w+_banner$/.test(id) && !id.endsWith("_wall_banner")) {
    return [
      { size: [0.125, 0.25, 0.125], offset: [0.4375, 0, 0.4375], faces },
      { size: [1, 0.75, 0.0625], offset: [0, 0.25, 0.46875], faces },
    ];
  }
  // Wall banner: thin panel flush with the wall.
  if (/^\w+_wall_banner$/.test(id)) {
    const t = 0.0625;
    const f = facing || "north";
    if (f === "north") return [{ size: [1, 0.75, t], offset: [0, 0.15625, 0], faces }];
    if (f === "south") return [{ size: [1, 0.75, t], offset: [0, 0.15625, 1 - t], faces }];
    if (f === "west")  return [{ size: [t, 0.75, 1], offset: [0, 0.15625, 0], faces }];
    if (f === "east")  return [{ size: [t, 0.75, 1], offset: [1 - t, 0.15625, 0], faces }];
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

  // ── CAKE ─────────────────────────────────────────────────────────
  if (id === "cake") {
    const bites = parseInt(state.bites || "0", 10) || 0;
    // 1/16 inset all around; each bite removes 2/16 from +x side.
    const eaten = bites * 0.125;
    return [{
      size: [0.875 - eaten, 0.5, 0.875],
      offset: [0.0625 + eaten, 0, 0.0625],
      faces,
    }];
  }

  // ── CAULDRON ─────────────────────────────────────────────────────
  if (id === "cauldron" || id === "water_cauldron" || id === "lava_cauldron" || id === "powder_snow_cauldron") {
    const parts: BlockPart[] = [];
    // Four legs (2×3×2)
    const legXs = [0, 0.75];
    const legZs = [0, 0.75];
    for (const lx of legXs) for (const lz of legZs) {
      parts.push({ size: [0.25, 0.1875, 0.25], offset: [lx, 0, lz], faces });
    }
    // Walls form a thin box shell (2px thick, 13px tall) — approximate as 4 walls.
    const wallH = 0.8125;
    const wallY = 0.1875;
    const t = 0.125;
    parts.push({ size: [1, wallH, t], offset: [0, wallY, 0], faces });      // north
    parts.push({ size: [1, wallH, t], offset: [0, wallY, 1 - t], faces });  // south
    parts.push({ size: [t, wallH, 1 - 2 * t], offset: [0, wallY, t], faces });      // west
    parts.push({ size: [t, wallH, 1 - 2 * t], offset: [1 - t, wallY, t], faces });  // east
    // Bottom plate (3px above the base)
    parts.push({ size: [1 - 2 * t, 0.0625, 1 - 2 * t], offset: [t, 0.25, t], faces });
    return parts;
  }

  // ── COMPOSTER ────────────────────────────────────────────────────
  if (id === "composter") {
    const t = 0.125;
    const parts: BlockPart[] = [
      { size: [1, t, 1], offset: [0, 0, 0], faces },                    // floor
      { size: [1, 1 - t, t], offset: [0, t, 0], faces },                // north wall
      { size: [1, 1 - t, t], offset: [0, t, 1 - t], faces },            // south wall
      { size: [t, 1 - t, 1 - 2 * t], offset: [0, t, t], faces },        // west wall
      { size: [t, 1 - t, 1 - 2 * t], offset: [1 - t, t, t], faces },    // east wall
    ];
    return parts;
  }

  // ── ANVIL ────────────────────────────────────────────────────────
  if (id === "anvil" || id === "chipped_anvil" || id === "damaged_anvil") {
    // Long axis is perpendicular to `facing` (facing=north → top spans east-west).
    const f = facing || "north";
    const rotated = f === "east" || f === "west";
    // Base 12x4x12 (x/y/z)
    const base: BlockPart = { size: [0.75, 0.25, 0.75], offset: [0.125, 0, 0.125], faces };
    // Neck lower 8×1×6, upper 6×2×4 (long axis along Z when facing north)
    let neck1: BlockPart, neck2: BlockPart, top: BlockPart;
    if (!rotated) {
      neck1 = { size: [0.5, 0.0625, 0.375], offset: [0.25, 0.25, 0.3125], faces };
      neck2 = { size: [0.375, 0.125, 0.25], offset: [0.3125, 0.3125, 0.375], faces };
      top   = { size: [0.875, 0.25, 0.625], offset: [0.0625, 0.4375, 0.1875], faces };
    } else {
      neck1 = { size: [0.375, 0.0625, 0.5], offset: [0.3125, 0.25, 0.25], faces };
      neck2 = { size: [0.25, 0.125, 0.375], offset: [0.375, 0.3125, 0.3125], faces };
      top   = { size: [0.625, 0.25, 0.875], offset: [0.1875, 0.4375, 0.0625], faces };
    }
    return [base, neck1, neck2, top];
  }

  // ── ENCHANTING TABLE ─────────────────────────────────────────────
  if (id === "enchanting_table") {
    return [{ size: [1, 0.75, 1], offset: [0, 0, 0], faces }];
  }

  // ── BREWING STAND ────────────────────────────────────────────────
  if (id === "brewing_stand") {
    const cutFaces = { ...faces, transparent: true, cutout: true };
    return [
      { size: [0.4375, 0.125, 0.4375], offset: [0.28125, 0, 0.28125], faces }, // base disc (approx)
      { size: [0.125, 0.875, 0.125], offset: [0.4375, 0.125, 0.4375], faces: cutFaces }, // rod
    ];
  }

  // ── CAMPFIRE / SOUL CAMPFIRE ─────────────────────────────────────
  if (id === "campfire" || id === "soul_campfire") {
    return [{ size: [1, 0.4375, 1], offset: [0, 0, 0],
              faces: { ...faces, transparent: true, cutout: true } }];
  }

  // ── DAYLIGHT DETECTOR ────────────────────────────────────────────
  if (id === "daylight_detector") {
    return [{ size: [1, 0.375, 1], offset: [0, 0, 0], faces }];
  }

  // ── FLOWER POT ───────────────────────────────────────────────────
  if (id === "flower_pot" || id.startsWith("potted_")) {
    return [{ size: [0.375, 0.375, 0.375], offset: [0.3125, 0, 0.3125], faces }];
  }

  // ── LECTERN ──────────────────────────────────────────────────────
  if (id === "lectern") {
    return [
      // Base 16x2x16
      { size: [1, 0.125, 1], offset: [0, 0, 0], faces },
      // Post 4x12x4
      { size: [0.25, 0.75, 0.25], offset: [0.375, 0.125, 0.375], faces },
      // Reading surface 16x2x16 tilted (approx as flat top)
      { size: [1, 0.125, 1], offset: [0, 0.875, 0], faces },
    ];
  }

  // ── GRINDSTONE ───────────────────────────────────────────────────
  if (id === "grindstone") {
    // Two side pivots + central wheel; approximate as wheel + 2 legs.
    return [
      { size: [0.25, 0.5, 0.5], offset: [0, 0.25, 0.25], faces },
      { size: [0.25, 0.5, 0.5], offset: [0.75, 0.25, 0.25], faces },
      { size: [0.5, 0.75, 0.5], offset: [0.25, 0.125, 0.25], faces },
    ];
  }

  // ── BELL ─────────────────────────────────────────────────────────
  if (id === "bell") {
    // Simplified bell body: 6×7×6 hanging near top.
    return [{ size: [0.375, 0.4375, 0.375], offset: [0.3125, 0.375, 0.3125], faces }];
  }

  // ── BEACON ───────────────────────────────────────────────────────
  if (id === "beacon") {
    // Glass shell (full cube, transparent) + solid inner core.
    return [
      { size: [1, 1, 1], offset: [0, 0, 0], faces: { ...faces, transparent: true, cutout: true } },
      { size: [0.5, 0.5, 0.5], offset: [0.25, 0.1875, 0.25],
        faces: { top: "obsidian", bottom: "obsidian", north: "obsidian",
                 south: "obsidian", east: "obsidian", west: "obsidian" } },
    ];
  }

  // ── CONDUIT ──────────────────────────────────────────────────────
  if (id === "conduit") {
    return [{ size: [0.375, 0.375, 0.375], offset: [0.3125, 0.3125, 0.3125],
              faces: { ...faces, transparent: true, cutout: true } }];
  }

  // ── END PORTAL FRAME ─────────────────────────────────────────────
  if (id === "end_portal_frame") {
    const parts: BlockPart[] = [
      { size: [1, 0.8125, 1], offset: [0, 0, 0], faces },
    ];
    if (state.eye === "true") {
      parts.push({ size: [0.5, 0.1875, 0.5], offset: [0.25, 0.8125, 0.25], faces });
    }
    return parts;
  }

  // ── DECORATED POT ────────────────────────────────────────────────
  if (id === "decorated_pot") {
    return [{ size: [0.875, 1, 0.875], offset: [0.0625, 0, 0.0625], faces }];
  }

  // ── TURTLE EGG / SEA PICKLE ──────────────────────────────────────
  if (id === "turtle_egg") {
    return [{ size: [0.4375, 0.4375, 0.4375], offset: [0.28125, 0, 0.28125],
              faces: { ...faces, transparent: true, cutout: true } }];
  }
  if (id === "sea_pickle") {
    return [{ size: [0.375, 0.375, 0.375], offset: [0.3125, 0, 0.3125],
              faces: { ...faces, transparent: true, cutout: true } }];
  }

  // ── CANDLES ──────────────────────────────────────────────────────
  if (id === "candle" || /^\w+_candle$/.test(id)) {
    return [{ size: [0.125, 0.375, 0.125], offset: [0.4375, 0, 0.4375],
              faces: { ...faces, transparent: true, cutout: true } }];
  }

  // ── CHORUS PLANT / FLOWER ────────────────────────────────────────
  if (id === "chorus_plant" || id === "chorus_flower") {
    return [{ size: [0.5, 0.5, 0.5], offset: [0.25, 0.25, 0.25], faces }];
  }

  // ── AMETHYST BUDS / CLUSTERS ─────────────────────────────────────
  if (id === "amethyst_cluster" || id === "large_amethyst_bud" ||
      id === "medium_amethyst_bud" || id === "small_amethyst_bud") {
    const h = id === "amethyst_cluster" ? 0.4375
            : id === "large_amethyst_bud" ? 0.3125
            : id === "medium_amethyst_bud" ? 0.25 : 0.1875;
    const w = id === "small_amethyst_bud" ? 0.1875 : 0.25;
    return [{ size: [w, h, w], offset: [(1 - w) / 2, 0, (1 - w) / 2],
              faces: { ...faces, transparent: true, cutout: true } }];
  }

  // ── CHESTS ───────────────────────────────────────────────────────
  // 14×10×14 body inset by 1px, plus a small latch on the front face.
  if (id === "chest" || id === "trapped_chest" || id === "ender_chest") {
    const body: BlockPart = {
      size: [0.875, 0.875, 0.875],
      offset: [0.0625, 0, 0.0625],
      faces,
    };
    const f = facing || "north";
    // Latch: 2×4×1 tab on the front, centered horizontally, upper half.
    const l = 0.0625; // 1px thick
    const w = 0.125;  // 2px wide
    const h = 0.25;   // 4px tall
    let latch: BlockPart | null = null;
    const y = 0.4375;
    if (f === "north") latch = { size: [w, h, l], offset: [0.4375, y, 0], faces };
    else if (f === "south") latch = { size: [w, h, l], offset: [0.4375, y, 1 - l], faces };
    else if (f === "west")  latch = { size: [l, h, w], offset: [0, y, 0.4375], faces };
    else if (f === "east")  latch = { size: [l, h, w], offset: [1 - l, y, 0.4375], faces };
    return latch ? [body, latch] : [body];
  }

  // ── SHULKER BOXES ────────────────────────────────────────────────
  // Closed shulker box is effectively a full cube; approximate with a
  // 16×12 base + 16×4 lid to hint at the split.
  if (id === "shulker_box" || /^\w+_shulker_box$/.test(id)) {
    return [
      { size: [1, 0.75, 1], offset: [0, 0, 0], faces },
      { size: [1, 0.25, 1], offset: [0, 0.75, 0], faces },
    ];
  }

  // ── BARREL ───────────────────────────────────────────────────────
  // Full cube; texture handles open/closed lid.
  if (id === "barrel") {
    return [{ size: [1, 1, 1], offset: [0, 0, 0], faces }];
  }

  // Generic fallback: full cube.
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
function uniformFaces(t: string): FaceTextures {
  return { top: t, bottom: t, north: t, south: t, east: t, west: t };
}

/** Override only the face pointing in `facing` direction. */
function frontFace(facing: string | undefined, tex: string): Partial<FaceTextures> {
  const dir = facing === "up" ? "top" : facing === "down" ? "bottom" : (facing || "north");
  return { [dir]: tex } as Partial<FaceTextures>;
}

/**
 * Box defined in pixel coords (0..16) for a NORTH-facing block (front at z=0),
 * rotated to the given facing. Returns a unit-space BlockPart.
 */
function directionalBox(
  from: [number, number, number], to: [number, number, number],
  facing: string | undefined, faces: FaceTextures,
): BlockPart {
  const map = (p: [number, number, number]): [number, number, number] => {
    const [x, y, z] = p;
    switch (facing) {
      case "south": return [16 - x, y, 16 - z];
      case "east": return [16 - z, y, x];
      case "west": return [z, y, 16 - x];
      case "up": return [x, 16 - z, y];
      case "down": return [x, z, 16 - y];
      default: return [x, y, z];
    }
  };
  const a = map(from), b = map(to);
  const min = [0, 1, 2].map((i) => Math.min(a[i], b[i]) / 16) as [number, number, number];
  const max = [0, 1, 2].map((i) => Math.max(a[i], b[i]) / 16) as [number, number, number];
  return { size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]], offset: min, faces };
}
