// Minecraft block model resolver.
// Fetches blockstate + model JSON files from the GitHub asset mirror,
// resolves parents, picks the right variant for the supplied block state,
// and returns a list of "parts" suitable for rendering with Three.js.

import { parseBlockState } from "./textures";

const BLOCKSTATE_BASE =
  "https://raw.githubusercontent.com/shibakarki/mc-assets/index/blockstates";
const MODEL_BASE =
  "https://raw.githubusercontent.com/shibakarki/mc-assets/index/models/block";

export type FaceDir = "up" | "down" | "north" | "south" | "east" | "west";

export interface ModelFace {
  texture: string; // bare texture name (e.g. "stone")
  uv?: [number, number, number, number]; // 0..16
  rotation?: 0 | 90 | 180 | 270;
  cullface?: FaceDir;
  tintindex?: number;
}

export interface ElementRotation {
  origin: [number, number, number]; // 0..16
  axis: "x" | "y" | "z";
  angle: number; // degrees
  rescale?: boolean;
}

export interface ModelElement {
  from: [number, number, number]; // 0..16
  to: [number, number, number];   // 0..16
  faces: Partial<Record<FaceDir, ModelFace>>;
  /** Element-local rotation (leaning wall torches, lantern handle, ...). */
  rotation?: ElementRotation;
  /** Blockstate rotation for the variant/multipart this element came from. */
  rotX?: number;
  rotY?: number;
}

export interface ResolvedModel {
  elements: ModelElement[];
  fallback?: boolean;
}

const blockstateCache = new Map<string, Promise<unknown>>();
const modelCache = new Map<string, Promise<unknown>>();

function fetchJson(url: string): Promise<unknown> {
  return fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
}

function getBlockstate(name: string): Promise<unknown> {
  let p = blockstateCache.get(name);
  if (!p) { p = fetchJson(`${BLOCKSTATE_BASE}/${name}.json`); blockstateCache.set(name, p); }
  return p;
}

function getModel(name: string): Promise<unknown> {
  let p = modelCache.get(name);
  if (!p) { p = fetchJson(`${MODEL_BASE}/${name}.json`); modelCache.set(name, p); }
  return p;
}

function matchPredicate(predicate: string, props: Record<string, string>): boolean {
  if (!predicate) return true;
  for (const pair of predicate.split(",")) {
    const [k, v] = pair.split("=");
    if (!k || v === undefined) continue;
    const actual = props[k.trim().toLowerCase()] ?? "";
    const allowed = v.split("|").map((s) => s.trim().toLowerCase());
    if (!allowed.includes(actual)) return false;
  }
  return true;
}

function matchWhen(when: unknown, props: Record<string, string>): boolean {
  if (!when || typeof when !== "object") return true;
  const w = when as Record<string, unknown>;
  if (Array.isArray(w.OR)) return (w.OR as unknown[]).some((sub) => matchWhen(sub, props));
  if (Array.isArray(w.AND)) return (w.AND as unknown[]).every((sub) => matchWhen(sub, props));
  for (const [k, v] of Object.entries(w)) {
    const actual = props[k.toLowerCase()] ?? "";
    const allowed = String(v).toLowerCase().split("|");
    if (!allowed.includes(actual)) return false;
  }
  return true;
}

interface VariantApply { model: string; x: number; y: number; }

function pickApply(apply: unknown): VariantApply | null {
  if (!apply) return null;
  if (Array.isArray(apply)) return pickApply(apply[0]);
  if (typeof apply !== "object") return null;
  const a = apply as Record<string, unknown>;
  if (typeof a.model !== "string") return null;
  return {
    model: a.model.replace(/^minecraft:/, "").replace(/^block\//, ""),
    x: typeof a.x === "number" ? a.x : 0,
    y: typeof a.y === "number" ? a.y : 0,
  };
}

function selectVariants(bs: unknown, props: Record<string, string>): VariantApply[] {
  if (!bs || typeof bs !== "object") return [];
  const b = bs as Record<string, unknown>;
  if (b.variants && typeof b.variants === "object") {
    const variants = b.variants as Record<string, unknown>;
    let match: VariantApply | null = null;
    for (const key of Object.keys(variants)) {
      if (matchPredicate(key, props)) {
        const a = pickApply(variants[key]);
        if (a) { match = a; break; }
      }
    }
    if (!match) match = pickApply(Object.values(variants)[0]);
    return match ? [match] : [];
  }
  if (Array.isArray(b.multipart)) {
    const out: VariantApply[] = [];
    for (const part of b.multipart as unknown[]) {
      if (!part || typeof part !== "object") continue;
      const p = part as Record<string, unknown>;
      if (matchWhen(p.when, props)) {
        const a = pickApply(p.apply);
        if (a) out.push(a);
      }
    }
    return out;
  }
  return [];
}

interface RawModel {
  parent?: string;
  textures?: Record<string, string | { sprite: string; force_translucent?: boolean }>;
  elements?: unknown[];
}

async function resolveModelChain(modelName: string, depth = 0): Promise<RawModel | null> {
  if (depth > 6) return null;
  const raw = (await getModel(modelName)) as RawModel | null;
  if (!raw) return null;
  if (!raw.parent) return raw;
  const parentName = raw.parent.replace(/^minecraft:/, "").replace(/^block\//, "");
  if (parentName === "block" || parentName === "thin_block") return raw;
  const parent = await resolveModelChain(parentName, depth + 1);
  if (!parent) return raw;
  return {
    textures: { ...(parent.textures || {}), ...(raw.textures || {}) },
    elements: raw.elements ?? parent.elements,
  };
}

export function resolveTextureRef(ref: string | undefined, textures: NonNullable<RawModel['textures']>): string {
  if (typeof ref !== 'string') return "";
  let v: string = ref;
  let depth = 0;
  while (v.startsWith("#") && depth++ < 8) {
    const next = textures[v.slice(1)];
    if (!next) return "";
    v = typeof next === 'string' ? next : next.sprite;
    if (typeof v !== 'string') return "";
  }
  return v.replace(/^minecraft:/, "").replace(/^block\//, "");
}

function asXYZ(v: unknown): [number, number, number] | null {
  if (!Array.isArray(v) || v.length < 3) return null;
  return [Number(v[0]), Number(v[1]), Number(v[2])];
}

function buildElements(raw: RawModel, rotX = 0, rotY = 0): ModelElement[] {
  const textures = raw.textures || {};
  const out: ModelElement[] = [];
  for (const e of raw.elements || []) {
    if (!e || typeof e !== "object") continue;
    const er = e as Record<string, unknown>;
    const from = asXYZ(er.from); const to = asXYZ(er.to);
    if (!from || !to) continue;
    const facesRaw = (er.faces as Record<string, unknown>) || {};
    const faces: ModelElement["faces"] = {};
    for (const dir of ["up", "down", "north", "south", "east", "west"] as const) {
      const f = facesRaw[dir] as Record<string, unknown> | undefined;
      if (!f) continue;
      const tex = resolveTextureRef(f.texture as string, textures);
      if (!tex) continue;
      faces[dir] = {
        texture: tex,
        uv: Array.isArray(f.uv) && f.uv.length === 4
          ? [Number(f.uv[0]), Number(f.uv[1]), Number(f.uv[2]), Number(f.uv[3])]
          : undefined,
        rotation: (typeof f.rotation === "number" ? f.rotation : 0) as 0 | 90 | 180 | 270,
        cullface: f.cullface as FaceDir | undefined,
        tintindex: typeof f.tintindex === "number" ? (f.tintindex as number) : undefined,
      };
    }
    // Element-local rotation (e.g. wall torch lean, lantern handle).
    let rotation: ElementRotation | undefined;
    const rotRaw = er.rotation as Record<string, unknown> | undefined;
    if (rotRaw && typeof rotRaw.angle === "number" && rotRaw.angle !== 0 &&
        (rotRaw.axis === "x" || rotRaw.axis === "y" || rotRaw.axis === "z")) {
      rotation = {
        origin: asXYZ(rotRaw.origin) || [8, 8, 8],
        axis: rotRaw.axis,
        angle: rotRaw.angle as number,
        rescale: rotRaw.rescale === true,
      };
    }
    out.push({ from, to, faces, rotation, rotX, rotY });
  }
  return out;
}

const resolvedCache = new Map<string, Promise<ResolvedModel>>();

type ModelLoadListener = (info: { blockId: string; ok: boolean }) => void;
const modelListeners = new Set<ModelLoadListener>();
export function onModelLoad(fn: ModelLoadListener) {
  modelListeners.add(fn);
  return () => modelListeners.delete(fn);
}
function emitModelLoad(blockId: string, ok: boolean) {
  modelListeners.forEach((l) => { try { l({ blockId, ok }); } catch { /* ignore */ } });
}

export function resolveBlockModel(blockId: string): Promise<ResolvedModel> {
  const cached = resolvedCache.get(blockId);
  if (cached) return cached;
  const p = (async (): Promise<ResolvedModel> => {
    const bare = blockId.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
    const props = parseBlockState(blockId);
    // Fluids have no block model in the vanilla asset set — synthesize a box
    // whose height follows the `level` property so flowing water steps down.
    if (bare === "water" || bare === "lava") {
      emitModelLoad(blockId, true);
      return { elements: synthesizeFluid(bare, props) };
    }
    const bs = await getBlockstate(bare);
    const applies = selectVariants(bs, props);
    if (applies.length === 0) {
      emitModelLoad(blockId, false);
      return { elements: [], fallback: true };
    }
    const elements: ModelElement[] = [];
    for (const a of applies) {
      const raw = await resolveModelChain(a.model);
      if (!raw) continue;
      // Keep each part's own x/y rotation — multipart models (fences, walls,
      // redstone wire) rotate individual parts, not the whole block.
      elements.push(...buildElements(raw, a.x, a.y));
    }
    if (elements.length === 0) {
      const synth = synthesizeBuiltinModel(bare, props);
      if (synth) {
        emitModelLoad(blockId, true);
        return { elements: synth };
      }
      emitModelLoad(blockId, false);
      return { elements: [], fallback: true };
    }
    emitModelLoad(blockId, true);
    return { elements };
  })();
  resolvedCache.set(blockId, p);
  return p;
}

/**
 * Water / lava: vanilla renders fluids with a special engine path, so the
 * block model JSON is empty. Build a box from the `level` state instead:
 * level 0 = source (~14/16 high), levels 1..7 step down, 8+ = falling column.
 */
function synthesizeFluid(bare: string, props: Record<string, string>): ModelElement[] {
  const level = parseInt(props.level || "0", 10);
  const h = Number.isFinite(level)
    ? level <= 0 ? 14.2 : level >= 8 ? 16 : Math.max(1.5, 14.2 - level * 1.78)
    : 14.2;
  const face: ModelFace = bare === "lava"
    ? { texture: "lava_still" }
    : { texture: "water_still", tintindex: 0 };
  const faces = { up: face, down: face, north: face, south: face, east: face, west: face };
  return [{ from: [0, 0, 0], to: [16, h, 16], faces }];
}

/**
 * Vanilla chests / shulker boxes use builtin/entity models with no elements.
 * Provide a hand-authored approximation so they render as a real chest-shaped
 * box instead of falling back to a flat colored cube.
 */
function synthesizeBuiltinModel(bare: string, props: Record<string, string>): ModelElement[] | null {
  const chestTex =
    bare === "ender_chest" ? "entity/chest/ender" :
    bare === "trapped_chest" ? "entity/chest/trapped" :
    bare === "chest" ? "entity/chest/normal" :
    null;
  if (chestTex) {
    // UVs map the 64x64 vanilla chest entity atlas (px / 4 = model uv units).
    const f = (uv: [number, number, number, number]) => ({ texture: chestTex, uv } as ModelFace);
    const lidSide = f([0, 3.5, 3.5, 4.75]);
    const baseSide = f([0, 10.75, 3.5, 8.25]); // atlas strip is stored upside down
    const base: ModelElement = {
      from: [1, 0, 1], to: [15, 10, 15],
      faces: {
        down: f([3.5, 4.75, 7, 8.25]), up: f([7, 4.75, 10.5, 8.25]),
        north: f([10.5, 10.75, 14, 8.25]), south: baseSide, east: baseSide, west: baseSide,
      },
    };
    const lid: ModelElement = {
      from: [1, 10, 1], to: [15, 14, 15],
      faces: {
        up: f([7, 0, 10.5, 3.5]), down: f([3.5, 0, 7, 3.5]),
        north: f([10.5, 3.5, 14, 4.75]), south: lidSide, east: lidSide, west: lidSide,
      },
    };
    const lf = f([0.25, 0.25, 0.75, 1.25]);
    const latch: ModelElement = {
      from: [7, 7, 0], to: [9, 11, 1],
      faces: { up: lf, down: lf, north: lf, south: lf, east: lf, west: lf },
    };
    const rotY = props.facing === "south" ? 180 : props.facing === "east" ? 90 : props.facing === "west" ? 270 : 0;
    return [base, lid, latch].map((e) => ({ ...e, rotY }));
  }
  const shulkerMatch = bare.match(/^(\w+_)?shulker_box$/);
  if (shulkerMatch) {
    const tex = bare;
    const face = { texture: tex } as ModelFace;
    const bottom: ModelElement = {
      from: [0, 0, 0], to: [16, 8, 16],
      faces: { up: face, down: face, north: face, south: face, east: face, west: face },
    };
    const top: ModelElement = {
      from: [0, 8, 0], to: [16, 16, 16],
      faces: { up: face, down: face, north: face, south: face, east: face, west: face },
    };
    return [bottom, top];
  }
  return null;
}
