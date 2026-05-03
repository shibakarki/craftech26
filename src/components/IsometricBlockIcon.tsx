import { useEffect, useRef, useState } from 'react';
import { resolveFaces } from '@/lib/schematic/textures';

const ASSET_BASE =
  'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures/block';

const ITEM_BASE =
  'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures/item';

// Cache rendered icons by `${blockId}@${size}`
const renderCache = new Map<string, string>();
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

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
  img: HTMLImageElement,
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
      let url = await renderIsometric(blockId, size);
      if (!url) url = await loadItemFlat(blockId);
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