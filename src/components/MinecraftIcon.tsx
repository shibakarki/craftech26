import { useState, useEffect, useRef } from 'react';

interface MinecraftIconProps {
  blockId: string;
  size?: number;
  className?: string;
}

// Asset base URL from the official Minecraft assets repository (1.21.11)
const ASSET_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures';

// Items that should render as flat 2D sprites (items that exist in survival Minecraft)
const FLAT_ITEMS = new Set([
  // Tools
  'wooden_sword', 'stone_sword', 'iron_sword', 'golden_sword', 'diamond_sword', 'netherite_sword',
  'wooden_pickaxe', 'stone_pickaxe', 'iron_pickaxe', 'golden_pickaxe', 'diamond_pickaxe', 'netherite_pickaxe',
  'wooden_axe', 'stone_axe', 'iron_axe', 'golden_axe', 'diamond_axe', 'netherite_axe',
  'wooden_shovel', 'stone_shovel', 'iron_shovel', 'golden_shovel', 'diamond_shovel', 'netherite_shovel',
  'wooden_hoe', 'stone_hoe', 'iron_hoe', 'golden_hoe', 'diamond_hoe', 'netherite_hoe',
  'bow', 'crossbow', 'trident', 'fishing_rod', 'carrot_on_a_stick', 'warped_fungus_on_a_stick',
  'flint_and_steel', 'shears', 'brush', 'spyglass', 'mace',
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
  'rabbit', 'cooked_rabbit', 'rabbit_stew', 'cod', 'cooked_cod', 'salmon', 'cooked_salmon',
  'tropical_fish', 'pufferfish', 'carrot', 'golden_carrot', 'potato', 'baked_potato', 'poisonous_potato',
  'beetroot', 'beetroot_soup', 'melon_slice', 'sweet_berries', 'glow_berries', 'cookie', 'pumpkin_pie',
  'mushroom_stew', 'suspicious_stew', 'rotten_flesh', 'spider_eye', 'chorus_fruit', 'dried_kelp', 
  'honey_bottle',
  // Materials & Resources
  'coal', 'charcoal', 'diamond', 'emerald', 'lapis_lazuli', 'quartz', 'amethyst_shard',
  'iron_ingot', 'gold_ingot', 'netherite_ingot', 'copper_ingot', 'iron_nugget', 'gold_nugget',
  'raw_iron', 'raw_gold', 'raw_copper', 'netherite_scrap',
  'stick', 'bone', 'bowl', 'brick', 'nether_brick',
  'paper', 'book', 'slime_ball', 'magma_cream', 'blaze_rod', 'blaze_powder', 'breeze_rod',
  'nether_star', 'ender_pearl', 'ender_eye', 'ghast_tear', 'prismarine_shard', 'prismarine_crystals',
  'rabbit_hide', 'leather', 'feather', 'string', 'gunpowder', 'flint', 'wheat', 'sugar',
  'sugar_cane', 'kelp', 'cactus', 'bamboo',
  'phantom_membrane', 'nautilus_shell', 'heart_of_the_sea', 'honeycomb', 'ink_sac', 'glow_ink_sac',
  'scute', 'armadillo_scute', 'turtle_scute',
  // Dyes
  'white_dye', 'orange_dye', 'magenta_dye', 'light_blue_dye', 'yellow_dye', 'lime_dye',
  'pink_dye', 'gray_dye', 'light_gray_dye', 'cyan_dye', 'purple_dye', 'blue_dye',
  'brown_dye', 'green_dye', 'red_dye', 'black_dye',
  // Redstone components
  'redstone', 'repeater', 'comparator',
  // Buckets
  'bucket', 'water_bucket', 'lava_bucket', 'milk_bucket', 'powder_snow_bucket',
  'pufferfish_bucket', 'salmon_bucket', 'cod_bucket', 'tropical_fish_bucket', 'axolotl_bucket', 'tadpole_bucket',
  // Projectiles & throwables
  'egg', 'snowball', 'arrow', 'spectral_arrow', 'tipped_arrow', 'fire_charge', 'ender_pearl',
  'wind_charge',
  // Utility items
  'clock', 'compass', 'recovery_compass', 'map', 'filled_map', 'name_tag', 'lead',
  'saddle', 'minecart', 'chest_minecart', 'furnace_minecart', 'tnt_minecart', 'hopper_minecart',
  'oak_boat', 'spruce_boat', 'birch_boat', 'jungle_boat', 'acacia_boat', 'dark_oak_boat', 
  'mangrove_boat', 'cherry_boat', 'bamboo_raft', 'pale_oak_boat',
  'oak_chest_boat', 'spruce_chest_boat', 'birch_chest_boat', 'jungle_chest_boat',
  'painting', 'item_frame', 'glow_item_frame', 'armor_stand',
  // Seeds & farming
  'wheat_seeds', 'beetroot_seeds', 'pumpkin_seeds', 'melon_seeds', 'torchflower_seeds', 'pitcher_pod',
  'nether_wart', 'cocoa_beans',
  // Potions & bottles
  'glass_bottle', 'potion', 'splash_potion', 'lingering_potion',
  'experience_bottle', 'dragon_breath', 'honey_bottle',
  // Fireworks
  'firework_rocket', 'firework_star',
  // Books & enchantments
  'written_book', 'writable_book', 'enchanted_book', 'knowledge_book',
  // Misc items
  'totem_of_undying', 'banner_pattern', 'disc_fragment_5', 'echo_shard', 'goat_horn',
  'bone_meal', 'trial_key', 'ominous_trial_key', 'ominous_bottle',
  // Music discs
  'music_disc_13', 'music_disc_cat', 'music_disc_blocks', 'music_disc_chirp', 'music_disc_creator',
  'music_disc_creator_music_box', 'music_disc_far', 'music_disc_mall', 'music_disc_mellohi',
  'music_disc_otherside', 'music_disc_pigstep', 'music_disc_precipice', 'music_disc_relic',
  'music_disc_stal', 'music_disc_strad', 'music_disc_wait', 'music_disc_ward', 'music_disc_5',
  // Smithing templates
  'netherite_upgrade_smithing_template', 'coast_armor_trim_smithing_template',
  'dune_armor_trim_smithing_template', 'eye_armor_trim_smithing_template',
  'host_armor_trim_smithing_template', 'raiser_armor_trim_smithing_template',
  'rib_armor_trim_smithing_template', 'sentry_armor_trim_smithing_template',
  'shaper_armor_trim_smithing_template', 'silence_armor_trim_smithing_template',
  'snout_armor_trim_smithing_template', 'spire_armor_trim_smithing_template',
  'tide_armor_trim_smithing_template', 'vex_armor_trim_smithing_template',
  'ward_armor_trim_smithing_template', 'wayfinder_armor_trim_smithing_template',
  'wild_armor_trim_smithing_template', 'flow_armor_trim_smithing_template', 'bolt_armor_trim_smithing_template',
  // Pottery sherds
  'angler_pottery_sherd', 'archer_pottery_sherd', 'arms_up_pottery_sherd', 'blade_pottery_sherd',
  'brewer_pottery_sherd', 'burn_pottery_sherd', 'danger_pottery_sherd', 'explorer_pottery_sherd',
  'flow_pottery_sherd', 'friend_pottery_sherd', 'guster_pottery_sherd', 'heart_pottery_sherd',
  'heartbreak_pottery_sherd', 'howl_pottery_sherd', 'miner_pottery_sherd', 'mourner_pottery_sherd',
  'plenty_pottery_sherd', 'prize_pottery_sherd', 'scrape_pottery_sherd', 'sheaf_pottery_sherd',
  'shelter_pottery_sherd', 'skull_pottery_sherd', 'snort_pottery_sherd',
  // Horse armor
  'leather_horse_armor', 'iron_horse_armor', 'golden_horse_armor', 'diamond_horse_armor', 'wolf_armor',
]);

// Blocks that need special texture mapping for proper isometric rendering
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
  'dispenser': { top: 'furnace_top', side: 'furnace_side', front: 'dispenser_front' },
  'dropper': { top: 'furnace_top', side: 'furnace_side', front: 'dropper_front' },
  'observer': { top: 'observer_top', side: 'observer_side', front: 'observer_front' },
  'piston': { top: 'piston_top', side: 'piston_side', front: 'piston_face' },
  'sticky_piston': { top: 'piston_top_sticky', side: 'piston_side', front: 'piston_face' },
  'tnt': { top: 'tnt_top', side: 'tnt_side' },
  'bookshelf': { top: 'oak_planks', side: 'bookshelf' },
  'chiseled_bookshelf': { top: 'chiseled_bookshelf_top', side: 'chiseled_bookshelf_side', front: 'chiseled_bookshelf_empty' },
  'barrel': { top: 'barrel_top', side: 'barrel_side' },
  'beehive': { top: 'beehive_end', side: 'beehive_side', front: 'beehive_front' },
  'bee_nest': { top: 'bee_nest_top', side: 'bee_nest_side', front: 'bee_nest_front' },
  'carved_pumpkin': { top: 'pumpkin_top', side: 'pumpkin_side', front: 'carved_pumpkin' },
  'jack_o_lantern': { top: 'pumpkin_top', side: 'pumpkin_side', front: 'jack_o_lantern' },
  'pumpkin': { top: 'pumpkin_top', side: 'pumpkin_side' },
  'melon': { top: 'melon_top', side: 'melon_side' },
  'hay_block': { top: 'hay_block_top', side: 'hay_block_side' },
  'bone_block': { top: 'bone_block_top', side: 'bone_block_side' },
  'quartz_pillar': { top: 'quartz_pillar_top', side: 'quartz_pillar' },
  'purpur_pillar': { top: 'purpur_pillar_top', side: 'purpur_pillar' },
  'sandstone': { top: 'sandstone_top', side: 'sandstone' },
  'red_sandstone': { top: 'red_sandstone_top', side: 'red_sandstone' },
  'cut_sandstone': { top: 'sandstone_top', side: 'cut_sandstone' },
  'cut_red_sandstone': { top: 'red_sandstone_top', side: 'cut_red_sandstone' },
  'chiseled_sandstone': { top: 'sandstone_top', side: 'chiseled_sandstone' },
  'chiseled_red_sandstone': { top: 'red_sandstone_top', side: 'chiseled_red_sandstone' },
  'ancient_debris': { top: 'ancient_debris_top', side: 'ancient_debris_side' },
  'basalt': { top: 'basalt_top', side: 'basalt_side' },
  'polished_basalt': { top: 'polished_basalt_top', side: 'polished_basalt_side' },
  'deepslate': { top: 'deepslate_top', side: 'deepslate' },
  'infested_deepslate': { top: 'deepslate_top', side: 'deepslate' },
  'reinforced_deepslate': { top: 'reinforced_deepslate_top', side: 'reinforced_deepslate_side' },
  'mud_bricks': { top: 'mud_bricks', side: 'mud_bricks' },
  'crafter': { top: 'crafter_top', side: 'crafter_side', front: 'crafter_south' },
  // Logs - handled specially in getTextureUrls
};

// Non-survival items that should be filtered out (creative-only, unobtainable, or technical)
const NON_SURVIVAL_ITEMS = new Set([
  'air', 'void_air', 'cave_air', 'light', 'barrier', 'structure_void', 'structure_block',
  'command_block', 'chain_command_block', 'repeating_command_block', 'command_block_minecart',
  'jigsaw', 'debug_stick', 'knowledge_book', 'spawner', 'infested_stone',
  'infested_cobblestone', 'infested_stone_bricks', 'infested_mossy_stone_bricks',
  'infested_cracked_stone_bricks', 'infested_chiseled_stone_bricks',
  'petrified_oak_slab', 'player_head', 'player_wall_head',
  // Technical blocks
  'moving_piston', 'piston_head', 'bubble_column', 'fire', 'soul_fire',
  'frosted_ice', 'nether_portal', 'end_portal', 'end_gateway',
  'tall_seagrass', 'kelp_plant', 'twisting_vines_plant', 'weeping_vines_plant',
  'cave_vines_plant', 'cave_vines', 'sweet_berry_bush', 'cocoa',
  'attached_pumpkin_stem', 'attached_melon_stem', 'pumpkin_stem', 'melon_stem',
  'potted_', // All potted plants
  'wall_torch', 'wall_banner', 'wall_sign', 'wall_head', 'wall_skull',
  'wall_hanging_sign', 'wall_fan',
  // Spawn eggs (technically obtainable but not from crafting)
  '_spawn_egg',
]);

const getCleanId = (blockId: string): string => {
  return blockId.replace('minecraft:', '').split('[')[0].toLowerCase();
};

const isNonSurvivalItem = (cleanId: string): boolean => {
  if (NON_SURVIVAL_ITEMS.has(cleanId)) return true;
  for (const pattern of NON_SURVIVAL_ITEMS) {
    if (pattern.endsWith('_') && cleanId.startsWith(pattern)) return true;
    if (pattern.startsWith('_') && cleanId.endsWith(pattern)) return true;
  }
  return false;
};

const isFlat2DItem = (cleanId: string): boolean => {
  if (FLAT_ITEMS.has(cleanId)) return true;
  
  // Check for item-like suffixes (tools, armor)
  const itemSuffixes = [
    '_sword', '_pickaxe', '_axe', '_shovel', '_hoe',
    '_helmet', '_chestplate', '_leggings', '_boots',
    '_horse_armor', '_spawn_egg', '_banner_pattern',
    '_pottery_sherd', '_smithing_template', '_music_disc',
  ];
  for (const suffix of itemSuffixes) {
    if (cleanId.endsWith(suffix)) return true;
  }
  
  return false;
};

const getTextureUrls = (cleanId: string): { top: string; side: string; front: string } => {
  const override = TEXTURE_OVERRIDES[cleanId];
  
  // Handle log variants
  if (cleanId.includes('_log') || cleanId.includes('_stem') || cleanId.includes('_wood')) {
    const baseName = cleanId.replace('stripped_', '');
    let topTexture = cleanId;
    
    if (cleanId.includes('_log')) {
      topTexture = cleanId.replace('_log', '_log_top');
    } else if (cleanId.includes('_stem')) {
      topTexture = cleanId.replace('_stem', '_stem_top');
    } else if (cleanId.includes('_wood')) {
      // Wood uses log texture on all sides
      const logName = cleanId.replace('_wood', '_log');
      return {
        top: `${ASSET_BASE}/block/${logName}.png`,
        side: `${ASSET_BASE}/block/${logName}.png`,
        front: `${ASSET_BASE}/block/${logName}.png`,
      };
    }
    
    return {
      top: `${ASSET_BASE}/block/${topTexture}.png`,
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

// Draw isometric cube with Minecraft GUI-style lighting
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
  
  // Standard Minecraft isometric angle (30 degrees)
  const angle = Math.PI / 6;
  const cos30 = Math.cos(angle);
  const sin30 = Math.sin(angle);
  
  const faceWidth = cubeSize * cos30;
  const faceHeight = cubeSize * sin30;
  const verticalHeight = cubeSize * 0.5;
  
  // Disable smoothing for pixelated look
  ctx.imageSmoothingEnabled = false;
  
  // Draw top face (brightest - lit from above)
  if (topImg) {
    ctx.save();
    ctx.translate(centerX, centerY - verticalHeight * 0.4);
    ctx.transform(cos30, sin30, -cos30, sin30, 0, 0);
    ctx.drawImage(topImg, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.restore();
  }
  
  // Draw left face (darkest - in shadow)
  if (sideImg) {
    ctx.save();
    ctx.translate(centerX - faceWidth / 2, centerY + faceHeight / 4);
    ctx.transform(cos30, -sin30, 0, 1, 0, 0);
    ctx.drawImage(sideImg, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    // Apply shadow overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(-cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.restore();
  }
  
  // Draw right face (medium lighting)
  if (frontImg) {
    ctx.save();
    ctx.translate(centerX + faceWidth / 2, centerY + faceHeight / 4);
    ctx.transform(cos30, sin30, 0, 1, 0, 0);
    ctx.drawImage(frontImg, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    // Apply slight shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(-cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize);
    ctx.restore();
  }
};

// Draw flat 2D item sprite
const draw2DItem = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number
) => {
  ctx.imageSmoothingEnabled = false;
  const padding = size * 0.08;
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

    // Clear canvas with transparent background
    ctx.clearRect(0, 0, size, size);
    
    // Skip non-survival items
    if (isNonSurvivalItem(cleanId)) {
      setFallback(true);
      return;
    }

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
          // Try item texture first
          let img: HTMLImageElement;
          try {
            img = await loadImage(getItemTextureUrl(cleanId));
          } catch {
            // Fallback to block texture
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

          // If no textures loaded at all, try as flat item or show fallback
          if (!top && !side && !front) {
            // Try item texture
            try {
              const itemImg = await loadImage(getItemTextureUrl(cleanId));
              draw2DItem(ctx, itemImg, size);
              setLoaded(true);
              return;
            } catch {
              throw new Error('No textures found');
            }
          }

          // Draw cube with available textures, using fallbacks
          drawIsometricCube(ctx, top, side || top, front || side || top, size);
          setLoaded(true);
        }
      } catch {
        // Last resort: try block texture as flat, then item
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
    // Fallback: show initial letter
    return (
      <div 
        className={`flex items-center justify-center bg-primary/20 rounded ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-xs font-bold text-primary" style={{ fontSize: size * 0.35 }}>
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
