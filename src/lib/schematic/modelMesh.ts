// Build Three.js geometry + materials from a ResolvedModel.
// Each model element becomes an axis-aligned box with custom per-face UVs.

import * as THREE from "three";
import type { FaceDir, ModelElement, ResolvedModel } from "./mcModel";
import { loadBlockTexture } from "./textures";

const FACE_DIRS: FaceDir[] = ["east", "west", "up", "down", "south", "north"];
// BoxGeometry material slot order: +x(east), -x(west), +y(up), -y(down), +z(south), -z(north)

export interface BakedElement {
  /** Cell-space (0..1) box origin (min corner). */
  offset: [number, number, number];
  /** Cell-space (0..1) size. */
  size: [number, number, number];
  /** Per-face data, keyed by AUTHORED direction (rotations are baked into geometry). */
  faces: Partial<Record<FaceDir, { texture: string; uv?: [number, number, number, number]; rotation?: 0 | 90 | 180 | 270; tintindex?: number; cullface?: FaceDir }>>;
  /** Blockstate rotation (degrees) applied around the cell center. */
  rotX: number;
  rotY: number;
  /** Element-local rotation (lean), applied before the blockstate rotation. */
  elemRot?: { origin: [number, number, number]; axis: "x" | "y" | "z"; angleRad: number; rescale?: boolean };
}

/**
 * Zero-thickness model planes (ladder, pressure plates, crossed plants) get
 * inflated to a sliver so BoxGeometry can render them.
 */
const MIN_THICKNESS = 0.0001;

export function bakeModel(model: ResolvedModel): BakedElement[] {
  const out: BakedElement[] = [];
  for (const el of model.elements) {
    const from = el.from.map((v) => v / 16) as [number, number, number];
    const to = el.to.map((v) => v / 16) as [number, number, number];
    const minV: [number, number, number] = [Math.min(from[0], to[0]), Math.min(from[1], to[1]), Math.min(from[2], to[2])];
    const maxV: [number, number, number] = [Math.max(from[0], to[0]), Math.max(from[1], to[1]), Math.max(from[2], to[2])];
    const size: [number, number, number] = [maxV[0] - minV[0], maxV[1] - minV[1], maxV[2] - minV[2]];
    for (let a = 0; a < 3; a++) {
      if (size[a] <= 0) {
        const c = (minV[a] + maxV[a]) / 2;
        size[a] = MIN_THICKNESS;
        minV[a] = c - MIN_THICKNESS / 2;
      }
    }

    const baked: BakedElement = {
      offset: minV, size, faces: {},
      rotX: el.rotX || 0,
      rotY: el.rotY || 0,
    };
    if (el.rotation && el.rotation.angle) {
      baked.elemRot = {
        origin: el.rotation.origin.map((v) => v / 16) as [number, number, number],
        axis: el.rotation.axis,
        angleRad: (el.rotation.angle * Math.PI) / 180,
        rescale: el.rotation.rescale,
      };
    }
    for (const dir of ["up", "down", "north", "south", "east", "west"] as FaceDir[]) {
      const f = el.faces[dir];
      if (!f) continue;
      baked.faces[dir] = { texture: f.texture, uv: f.uv ?? defaultFaceUV(dir, el.from, el.to), rotation: f.rotation, tintindex: f.tintindex, cullface: f.cullface };
    }
    out.push(baked);
  }
  return out;
}

/**
 * Build a BoxGeometry in CELL SPACE (0..1): custom per-face UVs, translated to
 * the element's authored position, with element lean + blockstate rotation
 * baked in. Instances are therefore placed at the block origin directly.
 */
export function defaultFaceUV(dir: FaceDir, from: number[], to: number[]): [number, number, number, number] {
  switch (dir) {
    case "down": return [from[0], 16 - to[2], to[0], 16 - from[2]];
    case "up": return [from[0], from[2], to[0], to[2]];
    case "north": return [16 - to[0], 16 - to[1], 16 - from[0], 16 - from[1]];
    case "south": return [from[0], 16 - to[1], to[0], 16 - from[1]];
    case "west": return [from[2], 16 - to[1], to[2], 16 - from[1]];
    case "east": return [16 - to[2], 16 - to[1], 16 - from[2], 16 - from[1]];
  }
}

export function buildElementGeometry(baked: BakedElement): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(baked.size[0], baked.size[1], baked.size[2]);
  const uvAttr = g.attributes.uv as THREE.BufferAttribute;
  const setFaceUV = (slot: number, uv: [number, number, number, number], rotation = 0) => {
    const [u1, v1, u2, v2] = uv;
    // Three.js BoxGeometry UVs per face: 4 vertices in order (top-left, top-right, bottom-left, bottom-right)
    // for a 2x2 grid in (0..1, 0..1). We map MC uv (0..16, top-left origin).
    const uA = u1 / 16, uB = u2 / 16;
    // MC v: 0 = top of texture; Three.js v: 1 = top
    const vA = 1 - v1 / 16, vB = 1 - v2 / 16;
    const off = slot * 4;
    const corners = [[uA, vA], [uA, vB], [uB, vB], [uB, vA]];
    [0, 3, 1, 2].forEach((corner, vertex) => {
      const [u, v] = corners[(corner + rotation / 90) % 4];
      uvAttr.setXY(off + vertex, u, v);
    });
  };
  // slot order matches FACE_DIRS
  FACE_DIRS.forEach((dir, slot) => {
    const f = baked.faces[dir];
    if (!f || !f.uv) return;
    setFaceUV(slot, f.uv, f.rotation);
  });
  uvAttr.needsUpdate = true;

  // Move the box to its authored cell-space center.
  g.translate(
    baked.offset[0] + baked.size[0] / 2,
    baked.offset[1] + baked.size[1] / 2,
    baked.offset[2] + baked.size[2] / 2,
  );

  // Element-local lean (wall torch, lantern handle, ...).
  if (baked.elemRot) {
    const [ox, oy, oz] = baked.elemRot.origin;
    const axis = new THREE.Vector3(
      baked.elemRot.axis === "x" ? 1 : 0,
      baked.elemRot.axis === "y" ? 1 : 0,
      baked.elemRot.axis === "z" ? 1 : 0,
    );
    const m = new THREE.Matrix4().makeRotationAxis(axis, baked.elemRot.angleRad);
    g.translate(-ox, -oy, -oz);
    if (baked.elemRot.rescale) {
      const s = 1 / Math.cos(baked.elemRot.angleRad);
      g.scale(axis.x ? 1 : s, axis.y ? 1 : s, axis.z ? 1 : s);
    }
    g.applyMatrix4(m);
    g.translate(ox, oy, oz);
  }

  // Blockstate rotation around the cell center. Vanilla's y is clockwise seen
  // from above (= negative angle in three.js), vanilla's x matches the
  // three.js sign. Verified against vanilla ladder/button/wall_torch data.
  const applyBlockRot = (m: THREE.Matrix4) => {
    g.translate(-0.5, -0.5, -0.5);
    g.applyMatrix4(m);
    g.translate(0.5, 0.5, 0.5);
  };
  if (baked.rotX) applyBlockRot(new THREE.Matrix4().makeRotationX(THREE.MathUtils.degToRad(baked.rotX)));
  if (baked.rotY) applyBlockRot(new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(-baked.rotY)));
  return g;
}

const TINT_GRASS = "#79c05a";
const TINT_FOLIAGE = "#5fa44b";
const TINT_WATER = "#3f76e4";

function tintForBlock(blockId: string, idx: number | undefined): string | null {
  if (idx === undefined) return null;
  const id = blockId.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
  if (id === "grass_block" || id === "tall_grass" || id === "fern" || id === "large_fern" || id === "grass" || id === "short_grass" || id === "sugar_cane" || id.endsWith("_vine") || id === "vine") return TINT_GRASS;
  if (id.endsWith("_leaves")) return TINT_FOLIAGE;
  if (id === "water") return TINT_WATER;
  return TINT_GRASS;
}

export async function buildElementMaterials(blockId: string, baked: BakedElement): Promise<THREE.Material[]> {
  const bare = blockId.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
  const isWater = bare === "water";
  const translucent = isWater || bare === "glass" || bare === "ice" || bare === "frosted_ice" || bare === "slime_block" || bare === "honey_block" || bare === "tinted_glass" || bare.endsWith("_stained_glass");
  // 6 materials in BoxGeometry order
  const mats = await Promise.all(FACE_DIRS.map(async (dir) => {
    const f = baked.faces[dir];
    if (!f) {
      return new THREE.MeshBasicMaterial({ visible: false });
    }
    const tex = await loadBlockTexture(f.texture);
    const tint = tintForBlock(blockId, f.tintindex);
    return new THREE.MeshLambertMaterial({
      map: tex || undefined,
      color: tint ? new THREE.Color(tint) : new THREE.Color(0xffffff),
      transparent: translucent,
      opacity: isWater ? 0.78 : 1,
      alphaTest: isWater ? 0 : 0.1,
      depthWrite: !translucent,
      side: THREE.FrontSide,
      // Vanilla grass overlays occupy the same plane as the dirt sides.
      polygonOffset: f.texture === "grass_block_side_overlay",
      polygonOffsetFactor: f.texture === "grass_block_side_overlay" ? -1 : 0,
      polygonOffsetUnits: f.texture === "grass_block_side_overlay" ? -1 : 0,
    });
  }));
  return mats;
}
