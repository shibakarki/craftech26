import { useEffect, useMemo, useRef, useState } from 'react';

interface MinecraftIconProps {
  blockId: string;
  size?: number;
  className?: string;
}

// Official Minecraft asset mirror (pinned to a tag that ships full 1.21 textures).
const ASSET_BASE =
  'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures';

// Items we never want to render an image for.
const INVISIBLE = new Set(['air', 'cave_air', 'void_air', 'light', 'barrier', 'structure_void']);

// Explicit overrides for items that have no item texture and a non-obvious block texture.
const OVERRIDES: Record<string, string[]> = {
  grass_block: ['block/grass_block_side'],
  dirt_path: ['block/dirt_path_top'],
  grass_path: ['block/dirt_path_top'],
  farmland: ['block/farmland'],
  water: ['block/water_still'],
  lava: ['block/lava_still'],
  wall_torch: ['block/torch'],
  redstone_wall_torch: ['block/redstone_torch'],
  soul_wall_torch: ['block/soul_torch'],
  iron_bars: ['block/iron_bars'],
  glass_pane: ['block/glass'],
  tripwire: ['block/tripwire'],
  redstone_wire: ['item/redstone'],
  piston_head: ['block/piston_top'],
  moving_piston: ['block/piston_top'],
  cocoa: ['block/cocoa_stage2'],
  end_portal_frame: ['block/end_portal_frame_top'],
  bamboo_sapling: ['block/bamboo_stage0'],
  attached_melon_stem: ['block/melon_stem'],
  attached_pumpkin_stem: ['block/pumpkin_stem'],
  melon_stem: ['block/melon_stem'],
  pumpkin_stem: ['block/pumpkin_stem'],
  carrots: ['block/carrots_stage3'],
  potatoes: ['block/potatoes_stage3'],
  wheat: ['block/wheat_stage7', 'item/wheat'],
  beetroots: ['block/beetroots_stage3'],
  nether_wart: ['block/nether_wart_stage2'],
  sweet_berry_bush: ['block/sweet_berries_stage3'],
  fire: ['block/fire_0'],
  soul_fire: ['block/soul_fire_0'],
  end_gateway: ['block/end_portal'],
  end_portal: ['block/end_portal'],
  nether_portal: ['block/obsidian'],
  bubble_column: ['block/water_still'],
  kelp_plant: ['block/kelp'],
  seagrass: ['block/seagrass'],
  tall_seagrass: ['block/tall_seagrass_top'],
  tall_grass: ['block/tall_grass_top'],
  large_fern: ['block/large_fern_top'],
};

const WOOD_BASES = new Set([
  'oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak',
  'mangrove', 'cherry', 'pale_oak', 'bamboo', 'crimson', 'warped',
]);

function buildCandidates(rawId: string): string[] {
  const id = rawId
    .replace(/^minecraft:/, '')
    .split('[')[0]
    .split('{')[0]
    .trim()
    .toLowerCase();

  const out: string[] = [];
  const push = (p: string) => {
    if (p && !out.includes(p)) out.push(p);
  };

  if (OVERRIDES[id]) OVERRIDES[id].forEach(push);

  // Pattern overrides first (more specific than generic suffix strip).
  let m = id.match(/^(\w+?)_stained_glass_pane$/);
  if (m) push(`block/${m[1]}_stained_glass`);

  m = id.match(/^(.+)_wall_(torch|sign|fan|banner|skull|head)$/);
  if (m) push(`block/${m[1]}_${m[2]}`);

  m = id.match(/^(white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)_bed$/);
  if (m) push(`block/${m[1]}_wool`);

  m = id.match(/^potted_(.+)$/);
  if (m) {
    push(`block/${m[1]}`);
    push(`item/${m[1]}`);
  }

  // Bamboo is a special "wood" group whose planks use a different stem.
  if (id === 'bamboo_mosaic') push('block/bamboo_mosaic');

  // Default item then block.
  push(`item/${id}`);
  push(`block/${id}`);

  // Doors render their top half as the block texture.
  if (id.endsWith('_door')) push(`block/${id}_top`);

  // Logs / stems / hyphae expose a `_side` texture.
  if (/(?:_log|_wood|_stem|_hyphae)$/.test(id)) {
    push(`block/${id}_side`);
    push(`block/${id.replace(/_log$/, '_log_top')}`);
  }

  // Stripped suffixes — fall back to base block, then plank/log textures for wood.
  const SUFFIXES = [
    '_stairs', '_slab', '_wall', '_fence_gate', '_fence',
    '_trapdoor', '_button', '_pressure_plate',
    '_sign', '_hanging_sign', '_wall_sign', '_wall_hanging_sign',
  ];
  for (const sfx of SUFFIXES) {
    if (!id.endsWith(sfx)) continue;
    const base = id.slice(0, -sfx.length);
    push(`item/${base}`);
    push(`block/${base}`);
    push(`block/${base}s`); // brick → bricks, planks already covered below
    if (WOOD_BASES.has(base)) push(`block/${base}_planks`);
  }

  return out;
}

function urlFor(path: string) {
  return `${ASSET_BASE}/${path}.png`;
}

// Module-level cache so repeated icons don't re-probe the network.
const resolved = new Map<string, string | null>();

function resolveTexture(id: string): Promise<string | null> {
  if (resolved.has(id)) return Promise.resolve(resolved.get(id)!);
  const candidates = buildCandidates(id);

  return new Promise((done) => {
    let i = 0;
    const tryNext = () => {
      if (i >= candidates.length) {
        resolved.set(id, null);
        return done(null);
      }
      const url = urlFor(candidates[i++]);
      const img = new Image();
      img.onload = () => {
        resolved.set(id, url);
        done(url);
      };
      img.onerror = tryNext;
      img.src = url;
    };
    tryNext();
  });
}

const MinecraftIcon = ({ blockId, size = 32, className = '' }: MinecraftIconProps) => {
  const cleanId = useMemo(
    () =>
      blockId
        .replace(/^minecraft:/, '')
        .split('[')[0]
        .split('{')[0]
        .trim()
        .toLowerCase(),
    [blockId],
  );

  const [src, setSrc] = useState<string | null>(() => resolved.get(cleanId) ?? null);
  const [failed, setFailed] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    if (INVISIBLE.has(cleanId)) {
      setSrc(null);
      setFailed(true);
      return;
    }
    const cached = resolved.get(cleanId);
    if (cached !== undefined) {
      setSrc(cached);
      setFailed(cached === null);
      return;
    }
    const my = ++reqId.current;
    setSrc(null);
    setFailed(false);
    resolveTexture(cleanId).then((url) => {
      if (my !== reqId.current) return;
      setSrc(url);
      setFailed(url === null);
    });
  }, [cleanId]);

  const boxStyle = { width: size, height: size } as const;

  if (failed || INVISIBLE.has(cleanId)) {
    return (
      <div
        className={`flex items-center justify-center bg-muted/50 rounded overflow-hidden ${className}`}
        style={boxStyle}
        title={cleanId}
      >
        <span className="text-[8px] text-muted-foreground text-center leading-tight px-0.5 break-all">
          {cleanId.replace(/_/g, ' ').slice(0, 14)}
        </span>
      </div>
    );
  }

  if (!src) {
    return <div className={`bg-muted/30 rounded animate-pulse ${className}`} style={boxStyle} aria-hidden />;
  }

  return (
    <img
      src={src}
      alt={cleanId}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
      style={{
        width: size,
        height: size,
        // Some textures (grass_block_side, water_still, fire_0, *_stem) are tall
        // sprite sheets — clip to the top frame so we render a single tile.
        objectFit: 'cover',
        objectPosition: 'top',
        imageRendering: 'pixelated',
        // Cross-browser pixel-art rendering.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...(({ ['imageRendering' as any]: 'crisp-edges' } as any)),
      }}
      onError={() => setFailed(true)}
    />
  );
};

export default MinecraftIcon;
