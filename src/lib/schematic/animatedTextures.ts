// Animated texture support for Minecraft block textures.
// Detects vertically-stacked frame strips, parses .mcmeta animation
// metadata, and ticks UV offsets on a global rAF loop.

import * as THREE from "three";

const MCMETA_BASE =
  "https://raw.githubusercontent.com/shibakarki/mc-assets/index/blocks";

interface AnimMeta {
  frametime: number; // ticks per frame (1 tick = 50ms)
  frames: number[];
}

const mcmetaCache = new Map<string, Promise<AnimMeta | null>>();

function fetchMcmeta(name: string): Promise<AnimMeta | null> {
  let p = mcmetaCache.get(name);
  if (p) return p;
  p = fetch(`${MCMETA_BASE}/${name}.png.mcmeta`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: unknown) => {
      if (!j || typeof j !== "object") return null;
      const a = (j as { animation?: Record<string, unknown> }).animation;
      if (!a) return null;
      const ft = typeof a.frametime === "number" ? (a.frametime as number) : 2;
      const frames = Array.isArray(a.frames)
        ? (a.frames as unknown[]).map((x) => (typeof x === "number" ? (x as number) : 0))
        : null;
      return { frametime: ft, frames: frames ?? [] };
    })
    .catch(() => null);
  mcmetaCache.set(name, p);
  return p;
}

interface Animated {
  texture: THREE.Texture;
  totalFrames: number;
  meta: AnimMeta | null;
  scrollX: boolean;
  startedAt: number;
  index: number;
}

const animated: Animated[] = [];

export async function setupAnimatedTexture(name: string, tex: THREE.Texture) {
  const img = tex.image as HTMLImageElement | undefined;
  if (!img || !img.width || !img.height) return;
  if (img.height <= img.width) return; // not a strip

  const totalFrames = Math.max(1, Math.round(img.height / img.width));
  const meta = await fetchMcmeta(name);

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1 / totalFrames);
  tex.offset.set(0, 1 - 1 / totalFrames);
  tex.needsUpdate = true;

  // *_flow side faces should scroll horizontally instead of cycling frames.
  const scrollX = /_flow$/.test(name);

  animated.push({ texture: tex, totalFrames, meta, scrollX, startedAt: performance.now(), index: 0 });
  ensureTicker();
}

let ticking = false;
function ensureTicker() {
  if (ticking) return;
  ticking = true;
  const tick = () => {
    const now = performance.now();
    for (const a of animated) {
      if (a.scrollX) {
        // Smooth horizontal scroll: 1 full unit per ~3 seconds.
        a.texture.offset.x = (now / 3000) % 1;
        continue;
      }
      const ms = a.meta?.frametime ? a.meta.frametime * 50 : 100;
      const elapsed = now - a.startedAt;
      const frameSlot = Math.floor(elapsed / ms);
      const frameList = a.meta?.frames && a.meta.frames.length ? a.meta.frames : null;
      const frame = frameList
        ? frameList[frameSlot % frameList.length] % a.totalFrames
        : frameSlot % a.totalFrames;
      if (frame !== a.index) {
        a.index = frame;
        a.texture.offset.y = 1 - (frame + 1) / a.totalFrames;
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
