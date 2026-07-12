import { useEffect, useRef, useState } from 'react';
import { resolveFaces } from '@/lib/schematic/textures';

const ASSET_BASE =
  'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures/block';

const ITEM_BASE =
  'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures/item';

const ENTITY_CHEST_BASE =
  'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures/entity/chest';

// Cache rendered icons by `${blockId}@${size}`
const renderCache = new Map<string, string>();
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

// Blocks that are NOT full cubes — render their flat item/block texture
// instead of forcing them into an isometric cube.
const FLAT_EXACT = new Set<string>([
  'ladder', 'vine', 'glow_lichen', 'sculk_vein', 'tripwire', 'tripwire_hook',
  'lever', 'string', 'redstone', 'redstone_wire', 'repeater', 'comparator',
  'lily_pad', 'kelp', 'kelp_plant', 'seagrass', 'tall_seagrass',
  'sugar_cane', 'bamboo', 'bamboo_sapling', 'cobweb', 'snow', 'rail',
  'powered_rail', 'detector_rail', 'activator_rail', 'chain', 'end_rod',
  'lightning_rod', 'iron_bars', 'glass_pane', 'fire', 'soul_fire',
  'nether_wart', 'wheat', 'carrots', 'potatoes', 'beetroots',
  'sweet_berry_bush', 'cocoa', 'pumpkin_stem', 'melon_stem',
  'attached_pumpkin_stem', 'attached_melon_stem', 'dead_bush', 'fern',
  'tall_grass', 'short_grass', 'grass', 'large_fern', 'pitcher_plant',
  'torchflower', 'torchflower_crop', 'hanging_roots', 'small_dripleaf',
  'big_dripleaf', 'big_dripleaf_stem', 'spore_blossom', 'cave_vines',
  'cave_vines_plant', 'weeping_vines', 'weeping_vines_plant',
  'twisting_vines', 'twisting_vines_plant',
  // Torches (plain names — the `_torch` suffix rule already covers wall/soul/redstone
  // variants like `wall_torch`, `soul_torch`, `redstone_torch`).
  'torch',
  // Non-full cubes that should use their flat inventory sprite in lists.
  'hopper', 'cauldron', 'water_cauldron', 'lava_cauldron', 'powder_snow_cauldron',
  'composter', 'brewing_stand', 'end_portal_frame', 'enchanting_table',
  'daylight_detector', 'turtle_egg', 'sniffer_egg', 'dragon_egg', 'conduit',
  'flower_pot', 'decorated_pot', 'sea_pickle', 'pointed_dripstone',
  'amethyst_bud', 'amethyst_cluster', 'small_amethyst_bud', 'medium_amethyst_bud', 'large_amethyst_bud',
]);

const FLAT_SUFFIXES = [
  '_trapdoor', '_door', '_carpet', '_pressure_plate', '_button',
  '_sign', '_hanging_sign', '_wall_sign', '_wall_hanging_sign',
  '_banner', '_wall_banner', '_skull', '_head', '_wall_skull', '_wall_head',
  '_torch', '_wall_torch', '_lantern',
  '_rail', '_fence', '_fence_gate', '_wall', '_pane',
  '_sapling', '_flower', '_bush', '_roots', '_fungus', '_sprouts',
  '_bed', '_candle', '_amethyst_bud', '_amethyst_cluster',
];

// Stairs still fall through to the flat sprite fallback; slabs are handled by
// a dedicated half-cube isometric renderer below.
const FLAT_INCLUDES = ['_stairs'];

function isNonFullCube(rawId: string): boolean {
  const id = rawId.replace(/^minecraft:/, '').split('[')[0].split('{')[0].trim().toLowerCase();
  if (FLAT_EXACT.has(id)) return true;
  if (FLAT_SUFFIXES.some((s) => id.endsWith(s))) return true;
  if (FLAT_INCLUDES.some((s) => id.includes(s))) return true;
  return false;
}

async function loadBlockFlat(blockId: string): Promise<string | null> {
  const cleanId = blockId.replace(/^minecraft:/, '').split('[')[0].split('{')[0].trim().toLowerCase();
  // Try item texture first (Minecraft inventory sprite), then block texture.
  // Torches only exist as block/*.png in this asset set.
  const isTorch = cleanId === 'torch' || cleanId.endsWith('_torch');
  const candidates: string[] = isTorch
    ? [`${ASSET_BASE}/${cleanId}.png`]
    : [`${ITEM_BASE}/${cleanId}.png`, `${ASSET_BASE}/${cleanId}.png`];
  // Door inventory icons live under item/<wood>_door for vanilla.
  if (cleanId.endsWith('_door') || cleanId.endsWith('_trapdoor')) {
    candidates.unshift(`${ITEM_BASE}/${cleanId}.png`);
  }
  for (const url of candidates) {
    const img = await loadImage(url);
    if (!img) continue;
    const c = document.createElement('canvas');
    const s = Math.max(img.width, img.height);
    c.width = s; c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    // Center the sprite in a square canvas to keep the icon square.
    ctx.drawImage(img, (s - img.width) / 2, (s - img.height) / 2);
    return c.toDataURL('image/png');
  }
  return null;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  let p = imageCache.get(url);
  if (p) return p;
  p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  imageCache.set(url, p);
  return p;
}

/** Draw a textured face as a parallelogram. p1=origin, p2=u-axis (1,0), p3=v-axis (0,1) */
function drawFace(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  shade: number,
  tint?: string
) {
  const w = img.width;
  const h = img.height;
  // Render the face (with optional tint) into an offscreen canvas, then transform.
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(img, 0, 0);
  if (tint) {
    octx.globalCompositeOperation = 'multiply';
    octx.fillStyle = tint;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(img, 0, 0);
    octx.globalCompositeOperation = 'source-over';
  }
  if (shade < 1) {
    octx.globalCompositeOperation = 'multiply';
    const g = Math.round(255 * shade);
    octx.fillStyle = `rgb(${g},${g},${g})`;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(img, 0, 0);
    octx.globalCompositeOperation = 'source-over';
  }

  const a = (p2.x - p1.x) / w;
  const b = (p2.y - p1.y) / w;
  const c = (p3.x - p1.x) / h;
  const d = (p3.y - p1.y) / h;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.transform(a, b, c, d, p1.x, p1.y);
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}

async function renderIsometric(blockId: string, size: number): Promise<string | null> {
  const faces = resolveFaces(blockId);
  const [topImg, sideImg, leftImg] = await Promise.all([
    loadImage(`${ASSET_BASE}/${faces.top}.png`),
    loadImage(`${ASSET_BASE}/${faces.east}.png`),
    loadImage(`${ASSET_BASE}/${faces.south}.png`),
  ]);
  if (!topImg || !sideImg || !leftImg) return null;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Isometric layout in a `size` x `size` square.
  const W = size;
  const H = size;
  const pad = Math.max(2, Math.floor(size * 0.06));
  const cw = W - pad * 2; // cube footprint width
  // For 30° iso, cube height in 2D = cw * sqrt(3)/2 ≈ cw * 0.866
  // We want it to fit vertically: total h = cw * (1/2 + 1/2 + 1/4) approximate
  // Simpler: half-height = cw / 4 (per face vertical), cube vertical extent = cw/2 + cw/4 + cw/4 = cw
  const halfW = cw / 2;
  const quarterW = cw / 4;

  const cx = W / 2;
  // Place so the cube fits centered vertically
  const totalH = halfW + halfW; // cw
  const top = (H - totalH) / 2;

  // 8 cube corners in 2D (top-down view rotated):
  const T = { x: cx, y: top }; // top apex of top face
  const R = { x: cx + halfW, y: top + quarterW }; // right corner top face
  const B = { x: cx, y: top + halfW }; // bottom of top face / top of body
  const L = { x: cx - halfW, y: top + quarterW }; // left corner top face
  const Rb = { x: cx + halfW, y: top + quarterW + halfW }; // right bottom
  const Bb = { x: cx, y: top + halfW + halfW }; // bottom bottom
  const Lb = { x: cx - halfW, y: top + quarterW + halfW }; // left bottom

  // TOP face: corners L (origin), T (u-axis), B (v-axis)? We want the texture
  // mapped so (0,0)→L, (1,0)→T, (0,1)→B which gives us a rhombus.
  const topTint = faces.tint && (!faces.tintFaces || faces.tintFaces.includes('top')) ? faces.tint : undefined;
  drawFace(ctx, topImg, L, T, B, 1.0, topTint);
  // RIGHT (east) face: origin B, u-axis R, v-axis Bb
  const rightTint = faces.tint && (!faces.tintFaces || faces.tintFaces.includes('east')) ? faces.tint : undefined;
  drawFace(ctx, sideImg, B, R, Bb, 0.85, rightTint);
  // LEFT (south) face: origin L, u-axis B, v-axis Lb
  const leftTint = faces.tint && (!faces.tintFaces || faces.tintFaces.includes('south')) ? faces.tint : undefined;
  drawFace(ctx, leftImg, L, B, Lb, 0.7, leftTint);

  // Draw subtle outline edges for readability
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(T.x, T.y); ctx.lineTo(R.x, R.y); ctx.lineTo(Rb.x, Rb.y);
  ctx.lineTo(Bb.x, Bb.y); ctx.lineTo(Lb.x, Lb.y); ctx.lineTo(L.x, L.y);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(B.x, B.y); ctx.lineTo(T.x, T.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(L.x, L.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(R.x, R.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(Bb.x, Bb.y);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

async function loadItemFlat(blockId: string): Promise<string | null> {
  const cleanId = blockId.replace(/^minecraft:/, '').replace(/\[.*$/, '').toLowerCase();
  const img = await loadImage(`${ITEM_BASE}/${cleanId}.png`);
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Render a bottom-slab icon: same isometric projection as a full block, but
 * only the lower half is drawn (top face is lowered, sides are half height).
 */
async function renderSlabIcon(blockId: string, size: number): Promise<string | null> {
  const faces = resolveFaces(blockId);
  const [topImg, sideImg, leftImg] = await Promise.all([
    loadImage(`${ASSET_BASE}/${faces.top}.png`),
    loadImage(`${ASSET_BASE}/${faces.east}.png`),
    loadImage(`${ASSET_BASE}/${faces.south}.png`),
  ]);
  if (!topImg || !sideImg || !leftImg) return null;

  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const W = size, H = size;
  const pad = Math.max(2, Math.floor(size * 0.06));
  const cw = W - pad * 2;
  const halfW = cw / 2;
  const quarterW = cw / 4;
  const halfH = halfW / 2; // side face is half the normal 2D height
  const cx = W / 2;
  // Center the half-cube vertically within the same footprint as a full cube.
  const totalH = halfW + halfH;
  const top = (H - totalH) / 2 + halfW / 2;

  const T  = { x: cx,          y: top };
  const R  = { x: cx + halfW,  y: top + quarterW };
  const B  = { x: cx,          y: top + halfW };
  const L  = { x: cx - halfW,  y: top + quarterW };
  const Rb = { x: cx + halfW,  y: top + quarterW + halfH };
  const Bb = { x: cx,          y: top + halfW + halfH };
  const Lb = { x: cx - halfW,  y: top + quarterW + halfH };

  // Slabs only use the bottom half of the side texture — sample it by drawing
  // the side texture into a half-height offscreen canvas first.
  const sideHalf = (img: HTMLImageElement): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = Math.max(1, Math.floor(img.height / 2));
    const cctx = c.getContext('2d')!;
    cctx.imageSmoothingEnabled = false;
    // Bottom half of the texture (v = 8..16 in a 16-tall texture).
    cctx.drawImage(img, 0, Math.floor(img.height / 2), img.width, c.height, 0, 0, img.width, c.height);
    return c;
  };
  const sideCanvas = sideHalf(sideImg);
  const leftCanvas = sideHalf(leftImg);

  const topTint = faces.tint && (!faces.tintFaces || faces.tintFaces.includes('top')) ? faces.tint : undefined;
  drawFace(ctx, topImg, L, T, B, 1.0, topTint);
  const rightTint = faces.tint && (!faces.tintFaces || faces.tintFaces.includes('east')) ? faces.tint : undefined;
  drawFace(ctx, sideCanvas, B, R, Bb, 0.85, rightTint);
  const leftTint = faces.tint && (!faces.tintFaces || faces.tintFaces.includes('south')) ? faces.tint : undefined;
  drawFace(ctx, leftCanvas, L, B, Lb, 0.7, leftTint);

  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(T.x, T.y); ctx.lineTo(R.x, R.y); ctx.lineTo(Rb.x, Rb.y);
  ctx.lineTo(Bb.x, Bb.y); ctx.lineTo(Lb.x, Lb.y); ctx.lineTo(L.x, L.y);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(B.x, B.y); ctx.lineTo(T.x, T.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(L.x, L.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(R.x, R.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(Bb.x, Bb.y);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

/**
 * Render a chest icon by compositing the vanilla chest entity texture
 * (single-chest 64x64 atlas) into per-face canvases and projecting them
 * isometrically. `kind` picks the atlas + tint.
 */
async function renderChestIcon(
  kind: 'normal' | 'trapped' | 'ender',
  size: number,
): Promise<string | null> {
  const url = kind === 'ender'
    ? `${ENTITY_CHEST_BASE}/ender.png`
    : `${ENTITY_CHEST_BASE}/normal.png`;
  const src = await loadImage(url);
  if (!src) return null;
  const tint = kind === 'trapped' ? '#ff6060' : undefined;

  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const cctx = c.getContext('2d')!;
    cctx.imageSmoothingEnabled = false;
    return { c, ctx: cctx };
  };

  // Top of the closed chest is the top of the lid: (28, 0, 14, 14).
  const topF = mk(16, 16);
  topF.ctx.drawImage(src, 28, 0, 14, 14, 1, 1, 14, 14);

  // Front: lid front strip (14, 14, 14, 5) stacked over body front (14, 33, 14, 10).
  // Chest is 15px tall total; padded to 16 with 1px transparent margin.
  const frontF = mk(16, 16);
  frontF.ctx.drawImage(src, 14, 14, 14, 5, 1, 1, 14, 5);
  frontF.ctx.drawImage(src, 14, 33, 14, 10, 1, 6, 14, 10);
  // Latch/knob (1, 1, 2, 4) centered on the front seam.
  frontF.ctx.drawImage(src, 1, 1, 2, 4, 7, 4, 2, 4);

  // Side: lid side (0, 14, 14, 5) + body side (0, 33, 14, 10).
  const sideF = mk(16, 16);
  sideF.ctx.drawImage(src, 0, 14, 14, 5, 1, 1, 14, 5);
  sideF.ctx.drawImage(src, 0, 33, 14, 10, 1, 6, 14, 10);

  // Compose isometric — reuses the standard cube layout so the icon lines up
  // with other blocks in the material list.
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const W = size, H = size;
  const pad = Math.max(2, Math.floor(size * 0.06));
  const cw = W - pad * 2;
  const halfW = cw / 2;
  const quarterW = cw / 4;
  const cx = W / 2;
  const totalH = halfW + halfW;
  const top = (H - totalH) / 2;

  const T  = { x: cx,          y: top };
  const R  = { x: cx + halfW,  y: top + quarterW };
  const B  = { x: cx,          y: top + halfW };
  const L  = { x: cx - halfW,  y: top + quarterW };
  const Rb = { x: cx + halfW,  y: top + quarterW + halfW };
  const Bb = { x: cx,          y: top + halfW + halfW };
  const Lb = { x: cx - halfW,  y: top + quarterW + halfW };

  drawFace(ctx, topF.c, L, T, B, 1.0, tint);
  // Right face = the chest side (no knob) so the latch sits only on the front.
  drawFace(ctx, sideF.c, B, R, Bb, 0.85, tint);
  // Left face = the chest front, showing the latch pointing at the viewer.
  drawFace(ctx, frontF.c, L, B, Lb, 0.7, tint);

  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(T.x, T.y); ctx.lineTo(R.x, R.y); ctx.lineTo(Rb.x, Rb.y);
  ctx.lineTo(Bb.x, Bb.y); ctx.lineTo(Lb.x, Lb.y); ctx.lineTo(L.x, L.y);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(B.x, B.y); ctx.lineTo(T.x, T.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(L.x, L.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(R.x, R.y);
  ctx.moveTo(B.x, B.y); ctx.lineTo(Bb.x, Bb.y);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

interface Props {
  blockId: string;
  size?: number;
  className?: string;
}

const IsometricBlockIcon = ({ blockId, size = 40, className = '' }: Props) => {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const key = `${blockId}@${size}`;
    if (renderCache.has(key)) {
      setSrc(renderCache.get(key)!);
      return;
    }
    (async () => {
      let url: string | null = null;
      const cid = blockId.replace(/^minecraft:/, '').split('[')[0].split('{')[0].trim().toLowerCase();
      if (cid === 'chest') {
        url = await renderChestIcon('normal', size);
      } else if (cid === 'trapped_chest') {
        url = await renderChestIcon('trapped', size);
      } else if (cid === 'ender_chest') {
        url = await renderChestIcon('ender', size);
      } else if (cid.endsWith('_slab')) {
        url = await renderSlabIcon(blockId, size);
        if (!url) url = await renderIsometric(blockId, size);
      } else if (isNonFullCube(blockId)) {
        url = await loadBlockFlat(blockId);
        if (!url) url = await renderIsometric(blockId, size);
      } else {
        url = await renderIsometric(blockId, size);
        if (!url) url = await loadItemFlat(blockId);
      }
      if (!mounted.current) return;
      if (url) {
        renderCache.set(key, url);
        setSrc(url);
      } else {
        setFailed(true);
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [blockId, size]);

  const cleanId = blockId.replace(/^minecraft:/, '').replace(/\[.*$/, '').toLowerCase();

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-muted/50 rounded ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-[8px] text-muted-foreground text-center leading-tight px-0.5">
          {cleanId.replace(/_/g, ' ').slice(0, 12)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src || ''}
      alt={cleanId}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: 'pixelated', width: size, height: size }}
    />
  );
};

export default IsometricBlockIcon;