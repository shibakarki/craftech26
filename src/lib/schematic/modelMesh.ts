// Build Three.js geometry + materials from a ResolvedModel.
// Each model element becomes an axis-aligned box with custom per-face UVs.

import * as THREE from "three";
import type { FaceDir, ModelElement, ResolvedModel } from "./mcModel";
import { loadBlockTexture } from "./textures";

const FACE_DIRS: FaceDir[] = ["east", "west", "up", "down", "south", "north"];
// BoxGeometry material slot order: +x(east), -x(west), +y(up), -y(down), +z(south), -z(north)

const ROT_FACE_Y: Record<FaceDir, FaceDir> = {
  // 90° around Y rotates the four horizontal faces; up/down unchanged.
  north: "east", east: "south", south: "west", west: "north",
  up: "up", down: "down",
};
const ROT_FACE_X: Record<FaceDir, FaceDir> = {
  // 90° around X (lifting north up): north -> up, up -> south, south -> down, down -> north
  north: "up", up: "south", south: "down", down: "north",
  east: "east", west: "west",
};

function applyRotFace(dir: FaceDir, rotX: number, rotY: number): FaceDir {
  let d = dir;
  let n = (((rotX % 360) + 360) % 360) / 90;
  for (let i = 0; i < n; i++) d = ROT_FACE_X[d];
  let m = (((rotY % 360) + 360) % 360) / 90;
  for (let i = 0; i < m; i++) d = ROT_FACE_Y[d];
  return d;
}

function rotPointY([x, y, z]: [number, number, number], deg: number, c: number): [number, number, number] {
  const r = (((deg % 360) + 360) % 360);
  if (r === 0) return [x, y, z];
  if (r === 90)  return [z, y, 2 * c - x];
  if (r === 180) return [2 * c - x, y, 2 * c - z];
  if (r === 270) return [2 * c - z, y, x];
  return [x, y, z];
}
function rotPointX([x, y, z]: [number, number, number], deg: number, c: number): [number, number, number] {
  const r = (((deg % 360) + 360) % 360);
  if (r === 0) return [x, y, z];
  if (r === 90)  return [x, z, 2 * c - y];
  if (r === 180) return [x, 2 * c - y, 2 * c - z];
  if (r === 270) return [x, 2 * c - z, y];
  return [x, y, z];
}

export interface BakedElement {
  /** Cell-space (0..1) box origin (min corner). */
  offset: [number, number, number];
  /** Cell-space (0..1) size. */
  size: [number, number, number];
  /** Per-face data, keyed by ROTATED direction. */
  faces: Partial<Record<FaceDir, { texture: string; uv?: [number, number, number, number]; tintindex?: number; cullface?: FaceDir }>>;
}

export function bakeModel(model: ResolvedModel): BakedElement[] {
  const out: BakedElement[] = [];
  for (const el of model.elements) {
    let from = el.from.map((v) => v / 16) as [number, number, number];
    let to = el.to.map((v) => v / 16) as [number, number, number];
    // Apply block-level rotation around cell center 0.5
    if (model.rotX) { from = rotPointX(from, model.rotX, 0.5); to = rotPointX(to, model.rotX, 0.5); }
    if (model.rotY) { from = rotPointY(from, model.rotY, 0.5); to = rotPointY(to, model.rotY, 0.5); }
    const minV: [number, number, number] = [Math.min(from[0], to[0]), Math.min(from[1], to[1]), Math.min(from[2], to[2])];
    const maxV: [number, number, number] = [Math.max(from[0], to[0]), Math.max(from[1], to[1]), Math.max(from[2], to[2])];
    const size: [number, number, number] = [maxV[0] - minV[0], maxV[1] - minV[1], maxV[2] - minV[2]];
    if (size[0] <= 0 || size[1] <= 0 || size[2] <= 0) continue;

    const baked: BakedElement = { offset: minV, size, faces: {} };
    for (const dir of ["up", "down", "north", "south", "east", "west"] as FaceDir[]) {
      const f = el.faces[dir];
      if (!f) continue;
      const rdir = applyRotFace(dir, model.rotX, model.rotY);
      const rcull = f.cullface ? applyRotFace(f.cullface, model.rotX, model.rotY) : undefined;
      baked.faces[rdir] = { texture: f.texture, uv: f.uv, tintindex: f.tintindex, cullface: rcull };
    }
    out.push(baked);
  }
  return out;
}

/** Build a BoxGeometry with custom UVs per face based on baked.faces uv. */
export function buildElementGeometry(baked: BakedElement): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(baked.size[0], baked.size[1], baked.size[2]);
  const uvAttr = g.attributes.uv as THREE.BufferAttribute;
  const setFaceUV = (slot: number, uv: [number, number, number, number]) => {
    const [u1, v1, u2, v2] = uv;
    // Three.js BoxGeometry UVs per face: 4 vertices in order (top-left, top-right, bottom-left, bottom-right)
    // for a 2x2 grid in (0..1, 0..1). We map MC uv (0..16, top-left origin).
    const uA = u1 / 16, uB = u2 / 16;
    // MC v: 0 = top of texture; Three.js v: 1 = top
    const vA = 1 - v1 / 16, vB = 1 - v2 / 16;
    const off = slot * 4;
    uvAttr.setXY(off + 0, uA, vA);
    uvAttr.setXY(off + 1, uB, vA);
    uvAttr.setXY(off + 2, uA, vB);
    uvAttr.setXY(off + 3, uB, vB);
  };
  // slot order matches FACE_DIRS
  FACE_DIRS.forEach((dir, slot) => {
    const f = baked.faces[dir];
    if (!f) return;
    if (f.uv) setFaceUV(slot, f.uv);
    // else: default 0..1 UV is fine for full-cube faces
  });
  uvAttr.needsUpdate = true;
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
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
    });
  }));
  return mats;
}
