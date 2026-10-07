// Synchronous accessors backed by an async model resolver.
// Provides immediate fallback values + a Promise to await full data.

import { resolveBlockModel, type ResolvedModel } from "./mcModel";
import { bakeModel, type BakedElement } from "./modelMesh";

interface Entry {
  promise: Promise<BakedElement[]>;
  baked?: BakedElement[];
  fullCube?: boolean;
  failed?: boolean;
}

const cache = new Map<string, Entry>();

export function isFullCubeBaked(b: BakedElement[]): boolean {
  // A grass overlay is a second element on the same full-cube boundary.
  if (!b.length) return false;
  return b.every((e) => (
    e.size[0] === 1 && e.size[1] === 1 && e.size[2] === 1 &&
    e.offset[0] === 0 && e.offset[1] === 0 && e.offset[2] === 0 && !e.elemRot
  ));
}

export function getBaked(blockId: string): Entry {
  let entry = cache.get(blockId);
  if (entry) return entry;
  const promise = resolveBlockModel(blockId).then((m: ResolvedModel) => {
    if (m.fallback || !m.elements.length) {
      const e = cache.get(blockId);
      if (e) e.failed = true;
      return [] as BakedElement[];
    }
    const baked = bakeModel(m);
    const e = cache.get(blockId);
    if (e) { e.baked = baked; e.fullCube = isFullCubeBaked(baked); }
    return baked;
  });
  entry = { promise };
  cache.set(blockId, entry);
  return entry;
}
