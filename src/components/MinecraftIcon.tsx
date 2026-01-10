import { useState, useEffect, useRef } from 'react';

interface MinecraftIconProps {
  blockId: string;
  size?: number;
  className?: string;
}

// Items that should render as flat 2D sprites (not 3D cubes)
const FLAT_ITEMS = new Set([
  // Tools
  'wooden_sword', 'stone_sword', 'iron_sword', 'golden_sword', 'diamond_sword', 'netherite_sword',
  'wooden_pickaxe', 'stone_pickaxe', 'iron_pickaxe', 'golden_pickaxe', 'diamond_pickaxe', 'netherite_pickaxe',
  'wooden_axe', 'stone_axe', 'iron_axe', 'golden_axe', 'diamond_axe', 'netherite_axe',
  'wooden_shovel', 'stone_shovel', 'iron_shovel', 'golden_shovel', 'diamond_shovel', 'netherite_shovel',
  'wooden_hoe', 'stone_hoe', 'iron_hoe', 'golden_hoe', 'diamond_hoe', 'netherite_hoe',
  'bow', 'crossbow', 'trident', 'fishing_rod', 'flint_and_steel', 'shears', 'brush',
  // Armor
  'leather_helmet', 'leather_chestplate', 'leather_leggings', 'leather_boots',
  'chainmail_helmet', 'chainmail_chestplate', 'chainmail_leggings', 'chainmail_boots',
  'iron_helmet', 'iron_chestplate', 'iron_leggings', 'iron_boots',
  'golden_helmet', 'golden_chestplate', 'golden_leggings', 'golden_boots',
  'diamond_helmet', 'diamond_chestplate', 'diamond_leggings', 'diamond_boots',
  'netherite_helmet', 'netherite_chestplate', 'netherite_leggings', 'netherite_boots',
  'turtle_helmet', 'elytra', 'shield',
  // Food
  'apple', 'golden_apple', 'enchanted_golden_apple', 'bread', 'porkchop', 'cooked_porkchop',
  'beef', 'cooked_beef', 'chicken', 'cooked_chicken', 'mutton', 'cooked_mutton',
  'rabbit', 'cooked_rabbit', 'cod', 'cooked_cod', 'salmon', 'cooked_salmon',
  'tropical_fish', 'pufferfish', 'carrot', 'potato', 'baked_potato', 'poisonous_potato',
  'beetroot', 'melon_slice', 'sweet_berries', 'glow_berries', 'cookie', 'pumpkin_pie',
  'cake', 'rotten_flesh', 'spider_eye', 'chorus_fruit', 'dried_kelp', 'honey_bottle',
  // Materials & Resources
  'coal', 'charcoal', 'diamond', 'emerald', 'lapis_lazuli', 'quartz', 'amethyst_shard',
  'iron_ingot', 'gold_ingot', 'netherite_ingot', 'copper_ingot', 'iron_nugget', 'gold_nugget',
  'raw_iron', 'raw_gold', 'raw_copper', 'stick', 'bone', 'bowl', 'brick', 'nether_brick',
  'paper', 'book', 'slime_ball', 'magma_cream', 'blaze_rod', 'blaze_powder',
  'nether_star', 'ender_pearl', 'ender_eye', 'ghast_tear', 'prismarine_shard', 'prismarine_crystals',
  'rabbit_hide', 'leather', 'feather', 'string', 'gunpowder', 'flint', 'wheat', 'sugar',
  'phantom_membrane', 'nautilus_shell', 'heart_of_the_sea', 'honeycomb', 'ink_sac', 'glow_ink_sac',
  // Redstone
  'redstone', 'redstone_torch', 'repeater', 'comparator',
  // Misc items
  'bucket', 'water_bucket', 'lava_bucket', 'milk_bucket', 'powder_snow_bucket',
  'egg', 'snowball', 'arrow', 'spectral_arrow', 'tipped_arrow', 'fire_charge',
  'clock', 'compass', 'recovery_compass', 'map', 'filled_map', 'name_tag', 'lead',
  'saddle', 'minecart', 'boat', 'torch', 'soul_torch', 'lantern', 'soul_lantern',
  'painting', 'item_frame', 'glow_item_frame', 'flower_pot', 'armor_stand',
  'wheat_seeds', 'beetroot_seeds', 'pumpkin_seeds', 'melon_seeds', 'nether_wart',
  'bone_meal', 'dye', 'glass_bottle', 'potion', 'splash_potion', 'lingering_potion',
  'experience_bottle', 'firework_rocket', 'firework_star', 'written_book', 'writable_book',
  'enchanted_book', 'knowledge_book', 'totem_of_undying', 'banner_pattern', 'disc_fragment_5',
  'echo_shard', 'goat_horn', 'dragon_breath', 'music_disc_13', 'music_disc_cat',
]);

// Blocks that need special texture mapping
const TEXTURE_OVERRIDES: Record<string, { top?: string; side?: string; front?: string }> = {
  'grass_block': { top: 'grass_block_top', side: 'grass_block_side' },
  'dirt_path': { top: 'dirt_path_top', side: 'dirt_path_side' },
  'podzol': { top: 'podzol_top', side: 'podzol_side' },
  'mycelium': { top: 'mycelium_top', side: 'mycelium_side' },
  'crimson_nylium': { top: 'crimson_nylium', side: 'crimson_nylium_side' },
  'warped_nylium': { top: 'warped_nylium', side: 'warped_nylium_side' },
  'crafting_table': { top: 'crafting_table_top', side: 'crafting_table_side', front: 'crafting_table_front' },
  'furnace': { top: 'furnace_top', side: 'furnace_side', front: 'furnace_front' },
  'blast_furnace': { top: 'blast_furnace_top', side: 'blast_furnace_side', front: 'blast_furnace_front' },
  'smoker': { top: 'smoker_top', side: 'smoker_side', front: 'smoker_front' },
  'dispenser': { top: 'dispenser_top', side: 'dispenser_side', front: 'dispenser_front_vertical' },
  'dropper': { top: 'dropper_top', side: 'dropper_side', front: 'dropper_front_vertical' },
  'observer': { top: 'observer_top', side: 'observer_side', front: 'observer_front' },
  'piston': { top: 'piston_top', side: 'piston_side', front: 'piston_face' },
  'sticky_piston': { top: 'piston_top_sticky', side: 'piston_side', front: 'piston_face' },
  'tnt': { top: 'tnt_top', side: 'tnt_side' },
  'bookshelf': { top: 'oak_planks', side: 'bookshelf' },
  'barrel': { top: 'barrel_top', side: 'barrel_side' },
  'beehive': { top: 'beehive_end', side: 'beehive_side', front: 'beehive_front' },
  'bee_nest': { top: 'bee_nest_top', side: 'bee_nest_side', front: 'bee_nest_front' },
  'carved_pumpkin': { top: 'pumpkin_top', side: 'pumpkin_side', front: 'carved_pumpkin' },
  'jack_o_lantern': { top: 'pumpkin_top', side: 'pumpkin_side', front: 'jack_o_lantern' },
  'pumpkin': { top: 'pumpkin_top', side: 'pumpkin_side' },
  'melon': { top: 'melon_top', side: 'melon_side' },
  'hay_block': { top: 'hay_block_top', side: 'hay_block_side' },
  'bone_block': { top: 'bone_block_top', side: 'bone_block_side' },
  'log': { top: '_log_top', side: '_log' },
};

// Get the base asset URL
const ASSET_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures';

const getCleanId = (blockId: string): string => {
  return blockId.replace('minecraft:', '').split('[')[0].toLowerCase();
};

const isFlat2DItem = (cleanId: string): boolean => {
  // Check if it's in our flat items list
  if (FLAT_ITEMS.has(cleanId)) return true;
  
  // Check for item-like suffixes
  const itemSuffixes = ['_sword', '_pickaxe', '_axe', '_shovel', '_hoe', '_helmet', '_chestplate', '_leggings', '_boots'];
  for (const suffix of itemSuffixes) {
    if (cleanId.endsWith(suffix)) return true;
  }
  
  return false;
};

const getTextureUrls = (cleanId: string): { top: string; side: string; front: string } => {
  const override = TEXTURE_OVERRIDES[cleanId];
  
  // Handle log variants
  if (cleanId.includes('_log') || cleanId.includes('_stem') || cleanId.includes('_wood')) {
    const baseName = cleanId.replace('_wood', '_log').replace('stripped_', '');
    return {
      top: `${ASSET_BASE}/block/${cleanId.includes('stripped') ? 'stripped_' : ''}${baseName.replace('_log', '_log_top').replace('_stem', '_stem_top')}.png`,
      side: `${ASSET_BASE}/block/${cleanId}.png`,
      front: `${ASSET_BASE}/block/${cleanId}.png`,
    };
  }
  
  if (override) {
    return {
      top: `${ASSET_BASE}/block/${override.top || cleanId}.png`,
      side: `${ASSET_BASE}/block/${override.side || cleanId}.png`,
      front: `${ASSET_BASE}/block/${override.front || override.side || cleanId}.png`,
    };
  }
  
  // Default: same texture on all sides
  return {
    top: `${ASSET_BASE}/block/${cleanId}.png`,
    side: `${ASSET_BASE}/block/${cleanId}.png`,
    front: `${ASSET_BASE}/block/${cleanId}.png`,
  };
};

const getItemTextureUrl = (cleanId: string): string => {
  return `${ASSET_BASE}/item/${cleanId}.png`;
};

// Draw isometric cube on canvas
const drawIsometricCube = (
  ctx: CanvasRenderingContext2D,
  topImg: HTMLImageElement | null,
  sideImg: HTMLImageElement | null,
  frontImg: HTMLImageElement | null,
  size: number
) => {
  const cubeSize = size * 0.65;
  const centerX = size / 2;
  const centerY = size / 2;
  
  // Isometric angles
  const angle = Math.PI / 6; // 30 degrees
  const cos30 = Math.cos(angle);
  const sin30 = Math.sin(angle);
  
  // Face dimensions
  const faceWidth = cubeSize * cos30;
  const faceHeight = cubeSize * sin30;
  const verticalHeight = cubeSize * 0.5;
  
  ctx.imageSmoothingEnabled = false;
  
  // Draw top face
  if (topImg) {
    ctx.save();
    ctx.translate(centerX, centerY - verticalHeight * 0.4);
    ctx.transform(cos30, sin30, -cos30, sin30, 0, 0);
    ctx.drawImage(topImg, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.restore();
  }
  
  // Draw left (side) face - slightly darkened
  if (sideImg) {
    ctx.save();
    ctx.translate(centerX - faceWidth / 2, centerY + faceHeight / 4);
    ctx.transform(cos30, -sin30, 0, 1, 0, 0);
    ctx.drawImage(sideImg, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(-cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.restore();
  }
  
  // Draw right (front) face - slightly lighter
  if (frontImg) {
    ctx.save();
    ctx.translate(centerX + faceWidth / 2, centerY + faceHeight / 4);
    ctx.transform(cos30, sin30, 0, 1, 0, 0);
    ctx.drawImage(frontImg, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(-cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.restore();
  }
};

// Draw flat 2D item
const draw2DItem = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number
) => {
  ctx.imageSmoothingEnabled = false;
  const padding = size * 0.1;
  const drawSize = size - padding * 2;
  ctx.drawImage(img, padding, padding, drawSize, drawSize);
};

const MinecraftIcon = ({ blockId, size = 32, className = '' }: MinecraftIconProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [fallback, setFallback] = useState(false);
  const cleanId = getCleanId(blockId);
  const isFlat = isFlat2DItem(cleanId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, size, size);

    const loadImage = (url: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
    };

    const render = async () => {
      try {
        if (isFlat) {
          // Try item texture first, then block texture
          let img: HTMLImageElement;
          try {
            img = await loadImage(getItemTextureUrl(cleanId));
          } catch {
            try {
              img = await loadImage(`${ASSET_BASE}/block/${cleanId}.png`);
            } catch {
              throw new Error('No texture found');
            }
          }
          draw2DItem(ctx, img, size);
          setLoaded(true);
        } else {
          // Load textures for 3D cube
          const urls = getTextureUrls(cleanId);
          
          const [topImg, sideImg, frontImg] = await Promise.allSettled([
            loadImage(urls.top),
            loadImage(urls.side),
            loadImage(urls.front),
          ]);

          const getImg = (result: PromiseSettledResult<HTMLImageElement>) => 
            result.status === 'fulfilled' ? result.value : null;

          const top = getImg(topImg);
          const side = getImg(sideImg);
          const front = getImg(frontImg);

          // If no textures loaded, show fallback
          if (!top && !side && !front) {
            throw new Error('No textures found');
          }

          drawIsometricCube(ctx, top, side || top, front || side || top, size);
          setLoaded(true);
        }
      } catch (e) {
        // Fallback: try block then item texture as flat image
        try {
          const img = await loadImage(`${ASSET_BASE}/block/${cleanId}.png`);
          draw2DItem(ctx, img, size);
          setLoaded(true);
        } catch {
          try {
            const img = await loadImage(getItemTextureUrl(cleanId));
            draw2DItem(ctx, img, size);
            setLoaded(true);
          } catch {
            setFallback(true);
          }
        }
      }
    };

    render();
  }, [blockId, size, cleanId, isFlat]);

  if (fallback) {
    return (
      <div 
        className={`flex items-center justify-center bg-primary/20 rounded ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-xs font-bold text-primary" style={{ fontSize: size * 0.4 }}>
          {cleanId.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={className}
      style={{ 
        imageRendering: 'pixelated',
        width: size,
        height: size,
      }}
    />
  );
};

export default MinecraftIcon;
