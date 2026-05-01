import { useState, useEffect, useCallback } from 'react';
import { Litematic } from '@kleppe/litematic-reader';
import pako from 'pako';
import { supabase } from '@/integrations/supabase/client';

export interface MaterialItem {
  blockId: string;
  displayName: string;
  quantity: number;
}

interface ParseResult {
  materials: MaterialItem[];
  error: string | null;
  isLoading: boolean;
}

// Vanilla Minecraft survival item name mappings
const MINECRAFT_NAMES: Record<string, string> = {
  // Logs
  'acacia_log': 'Acacia Log',
  'birch_log': 'Birch Log',
  'cherry_log': 'Cherry Log',
  'dark_oak_log': 'Dark Oak Log',
  'jungle_log': 'Jungle Log',
  'mangrove_log': 'Mangrove Log',
  'oak_log': 'Oak Log',
  'spruce_log': 'Spruce Log',
  'stripped_acacia_log': 'Stripped Acacia Log',
  'stripped_birch_log': 'Stripped Birch Log',
  'stripped_cherry_log': 'Stripped Cherry Log',
  'stripped_dark_oak_log': 'Stripped Dark Oak Log',
  'stripped_jungle_log': 'Stripped Jungle Log',
  'stripped_mangrove_log': 'Stripped Mangrove Log',
  'stripped_oak_log': 'Stripped Oak Log',
  'stripped_spruce_log': 'Stripped Spruce Log',
  
  // Planks
  'acacia_planks': 'Acacia Planks',
  'birch_planks': 'Birch Planks',
  'cherry_planks': 'Cherry Planks',
  'dark_oak_planks': 'Dark Oak Planks',
  'jungle_planks': 'Jungle Planks',
  'mangrove_planks': 'Mangrove Planks',
  'oak_planks': 'Oak Planks',
  'spruce_planks': 'Spruce Planks',
  'bamboo_planks': 'Bamboo Planks',
  'crimson_planks': 'Crimson Planks',
  'warped_planks': 'Warped Planks',
  
  // Stone types
  'stone': 'Stone',
  'cobblestone': 'Cobblestone',
  'mossy_cobblestone': 'Mossy Cobblestone',
  'smooth_stone': 'Smooth Stone',
  'stone_bricks': 'Stone Bricks',
  'mossy_stone_bricks': 'Mossy Stone Bricks',
  'cracked_stone_bricks': 'Cracked Stone Bricks',
  'chiseled_stone_bricks': 'Chiseled Stone Bricks',
  'granite': 'Granite',
  'polished_granite': 'Polished Granite',
  'diorite': 'Diorite',
  'polished_diorite': 'Polished Diorite',
  'andesite': 'Andesite',
  'polished_andesite': 'Polished Andesite',
  'deepslate': 'Deepslate',
  'cobbled_deepslate': 'Cobbled Deepslate',
  'polished_deepslate': 'Polished Deepslate',
  'deepslate_bricks': 'Deepslate Bricks',
  'deepslate_tiles': 'Deepslate Tiles',
  
  // Dirt and grass
  'dirt': 'Dirt',
  'grass_block': 'Grass Block',
  'coarse_dirt': 'Coarse Dirt',
  'podzol': 'Podzol',
  'rooted_dirt': 'Rooted Dirt',
  'mud': 'Mud',
  'muddy_mangrove_roots': 'Muddy Mangrove Roots',
  'farmland': 'Farmland',
  'mycelium': 'Mycelium',
  
  // Sand and gravel
  'sand': 'Sand',
  'red_sand': 'Red Sand',
  'gravel': 'Gravel',
  'sandstone': 'Sandstone',
  'red_sandstone': 'Red Sandstone',
  'smooth_sandstone': 'Smooth Sandstone',
  'smooth_red_sandstone': 'Smooth Red Sandstone',
  'cut_sandstone': 'Cut Sandstone',
  'cut_red_sandstone': 'Cut Red Sandstone',
  'chiseled_sandstone': 'Chiseled Sandstone',
  'chiseled_red_sandstone': 'Chiseled Red Sandstone',
  
  // Ores and minerals
  'coal_ore': 'Coal Ore',
  'deepslate_coal_ore': 'Deepslate Coal Ore',
  'iron_ore': 'Iron Ore',
  'deepslate_iron_ore': 'Deepslate Iron Ore',
  'copper_ore': 'Copper Ore',
  'deepslate_copper_ore': 'Deepslate Copper Ore',
  'gold_ore': 'Gold Ore',
  'deepslate_gold_ore': 'Deepslate Gold Ore',
  'redstone_ore': 'Redstone Ore',
  'deepslate_redstone_ore': 'Deepslate Redstone Ore',
  'emerald_ore': 'Emerald Ore',
  'deepslate_emerald_ore': 'Deepslate Emerald Ore',
  'lapis_ore': 'Lapis Lazuli Ore',
  'deepslate_lapis_ore': 'Deepslate Lapis Lazuli Ore',
  'diamond_ore': 'Diamond Ore',
  'deepslate_diamond_ore': 'Deepslate Diamond Ore',
  'nether_gold_ore': 'Nether Gold Ore',
  'nether_quartz_ore': 'Nether Quartz Ore',
  'ancient_debris': 'Ancient Debris',
  
  // Raw materials
  'coal': 'Coal',
  'charcoal': 'Charcoal',
  'raw_iron': 'Raw Iron',
  'raw_copper': 'Raw Copper',
  'raw_gold': 'Raw Gold',
  'diamond': 'Diamond',
  'emerald': 'Emerald',
  'lapis_lazuli': 'Lapis Lazuli',
  'quartz': 'Nether Quartz',
  'netherite_scrap': 'Netherite Scrap',
  
  // Ingots
  'iron_ingot': 'Iron Ingot',
  'gold_ingot': 'Gold Ingot',
  'copper_ingot': 'Copper Ingot',
  'netherite_ingot': 'Netherite Ingot',
  
  // Blocks
  'coal_block': 'Block of Coal',
  'iron_block': 'Block of Iron',
  'gold_block': 'Block of Gold',
  'diamond_block': 'Block of Diamond',
  'emerald_block': 'Block of Emerald',
  'lapis_block': 'Block of Lapis Lazuli',
  'redstone_block': 'Block of Redstone',
  'netherite_block': 'Block of Netherite',
  'copper_block': 'Block of Copper',
  'raw_iron_block': 'Block of Raw Iron',
  'raw_copper_block': 'Block of Raw Copper',
  'raw_gold_block': 'Block of Raw Gold',
  
  // Glass
  'glass': 'Glass',
  'glass_pane': 'Glass Pane',
  'tinted_glass': 'Tinted Glass',
  'white_stained_glass': 'White Stained Glass',
  'orange_stained_glass': 'Orange Stained Glass',
  'magenta_stained_glass': 'Magenta Stained Glass',
  'light_blue_stained_glass': 'Light Blue Stained Glass',
  'yellow_stained_glass': 'Yellow Stained Glass',
  'lime_stained_glass': 'Lime Stained Glass',
  'pink_stained_glass': 'Pink Stained Glass',
  'gray_stained_glass': 'Gray Stained Glass',
  'light_gray_stained_glass': 'Light Gray Stained Glass',
  'cyan_stained_glass': 'Cyan Stained Glass',
  'purple_stained_glass': 'Purple Stained Glass',
  'blue_stained_glass': 'Blue Stained Glass',
  'brown_stained_glass': 'Brown Stained Glass',
  'green_stained_glass': 'Green Stained Glass',
  'red_stained_glass': 'Red Stained Glass',
  'black_stained_glass': 'Black Stained Glass',
  
  // Wool
  'white_wool': 'White Wool',
  'orange_wool': 'Orange Wool',
  'magenta_wool': 'Magenta Wool',
  'light_blue_wool': 'Light Blue Wool',
  'yellow_wool': 'Yellow Wool',
  'lime_wool': 'Lime Wool',
  'pink_wool': 'Pink Wool',
  'gray_wool': 'Gray Wool',
  'light_gray_wool': 'Light Gray Wool',
  'cyan_wool': 'Cyan Wool',
  'purple_wool': 'Purple Wool',
  'blue_wool': 'Blue Wool',
  'brown_wool': 'Brown Wool',
  'green_wool': 'Green Wool',
  'red_wool': 'Red Wool',
  'black_wool': 'Black Wool',
  
  // Terracotta
  'terracotta': 'Terracotta',
  'white_terracotta': 'White Terracotta',
  'orange_terracotta': 'Orange Terracotta',
  'magenta_terracotta': 'Magenta Terracotta',
  'light_blue_terracotta': 'Light Blue Terracotta',
  'yellow_terracotta': 'Yellow Terracotta',
  'lime_terracotta': 'Lime Terracotta',
  'pink_terracotta': 'Pink Terracotta',
  'gray_terracotta': 'Gray Terracotta',
  'light_gray_terracotta': 'Light Gray Terracotta',
  'cyan_terracotta': 'Cyan Terracotta',
  'purple_terracotta': 'Purple Terracotta',
  'blue_terracotta': 'Blue Terracotta',
  'brown_terracotta': 'Brown Terracotta',
  'green_terracotta': 'Green Terracotta',
  'red_terracotta': 'Red Terracotta',
  'black_terracotta': 'Black Terracotta',
  
  // Concrete
  'white_concrete': 'White Concrete',
  'orange_concrete': 'Orange Concrete',
  'magenta_concrete': 'Magenta Concrete',
  'light_blue_concrete': 'Light Blue Concrete',
  'yellow_concrete': 'Yellow Concrete',
  'lime_concrete': 'Lime Concrete',
  'pink_concrete': 'Pink Concrete',
  'gray_concrete': 'Gray Concrete',
  'light_gray_concrete': 'Light Gray Concrete',
  'cyan_concrete': 'Cyan Concrete',
  'purple_concrete': 'Purple Concrete',
  'blue_concrete': 'Blue Concrete',
  'brown_concrete': 'Brown Concrete',
  'green_concrete': 'Green Concrete',
  'red_concrete': 'Red Concrete',
  'black_concrete': 'Black Concrete',
  
  // Functional blocks
  'crafting_table': 'Crafting Table',
  'furnace': 'Furnace',
  'blast_furnace': 'Blast Furnace',
  'smoker': 'Smoker',
  'smithing_table': 'Smithing Table',
  'enchanting_table': 'Enchanting Table',
  'anvil': 'Anvil',
  'chipped_anvil': 'Chipped Anvil',
  'damaged_anvil': 'Damaged Anvil',
  'grindstone': 'Grindstone',
  'stonecutter': 'Stonecutter',
  'loom': 'Loom',
  'cartography_table': 'Cartography Table',
  'fletching_table': 'Fletching Table',
  'brewing_stand': 'Brewing Stand',
  'cauldron': 'Cauldron',
  'composter': 'Composter',
  'barrel': 'Barrel',
  'lectern': 'Lectern',
  'beacon': 'Beacon',
  'conduit': 'Conduit',
  'lodestone': 'Lodestone',
  'respawn_anchor': 'Respawn Anchor',
  
  // Storage
  'chest': 'Chest',
  'trapped_chest': 'Trapped Chest',
  'ender_chest': 'Ender Chest',
  'shulker_box': 'Shulker Box',
  'white_shulker_box': 'White Shulker Box',
  
  // Redstone
  'redstone': 'Redstone Dust',
  'redstone_torch': 'Redstone Torch',
  'redstone_lamp': 'Redstone Lamp',
  'repeater': 'Redstone Repeater',
  'comparator': 'Redstone Comparator',
  'piston': 'Piston',
  'sticky_piston': 'Sticky Piston',
  'observer': 'Observer',
  'hopper': 'Hopper',
  'dispenser': 'Dispenser',
  'dropper': 'Dropper',
  'lever': 'Lever',
  'tripwire_hook': 'Tripwire Hook',
  'daylight_detector': 'Daylight Detector',
  'target': 'Target',
  'note_block': 'Note Block',
  'jukebox': 'Jukebox',
  'tnt': 'TNT',
  
  // Pressure plates
  'stone_pressure_plate': 'Stone Pressure Plate',
  'oak_pressure_plate': 'Oak Pressure Plate',
  'spruce_pressure_plate': 'Spruce Pressure Plate',
  'birch_pressure_plate': 'Birch Pressure Plate',
  'jungle_pressure_plate': 'Jungle Pressure Plate',
  'acacia_pressure_plate': 'Acacia Pressure Plate',
  'dark_oak_pressure_plate': 'Dark Oak Pressure Plate',
  'crimson_pressure_plate': 'Crimson Pressure Plate',
  'warped_pressure_plate': 'Warped Pressure Plate',
  'heavy_weighted_pressure_plate': 'Heavy Weighted Pressure Plate',
  'light_weighted_pressure_plate': 'Light Weighted Pressure Plate',
  
  // Buttons
  'stone_button': 'Stone Button',
  'oak_button': 'Oak Button',
  'spruce_button': 'Spruce Button',
  'birch_button': 'Birch Button',
  'jungle_button': 'Jungle Button',
  'acacia_button': 'Acacia Button',
  'dark_oak_button': 'Dark Oak Button',
  'crimson_button': 'Crimson Button',
  'warped_button': 'Warped Button',
  'polished_blackstone_button': 'Polished Blackstone Button',
  
  // Doors
  'oak_door': 'Oak Door',
  'spruce_door': 'Spruce Door',
  'birch_door': 'Birch Door',
  'jungle_door': 'Jungle Door',
  'acacia_door': 'Acacia Door',
  'dark_oak_door': 'Dark Oak Door',
  'crimson_door': 'Crimson Door',
  'warped_door': 'Warped Door',
  'iron_door': 'Iron Door',
  
  // Trapdoors
  'oak_trapdoor': 'Oak Trapdoor',
  'spruce_trapdoor': 'Spruce Trapdoor',
  'birch_trapdoor': 'Birch Trapdoor',
  'jungle_trapdoor': 'Jungle Trapdoor',
  'acacia_trapdoor': 'Acacia Trapdoor',
  'dark_oak_trapdoor': 'Dark Oak Trapdoor',
  'crimson_trapdoor': 'Crimson Trapdoor',
  'warped_trapdoor': 'Warped Trapdoor',
  'iron_trapdoor': 'Iron Trapdoor',
  
  // Fence and gates
  'oak_fence': 'Oak Fence',
  'spruce_fence': 'Spruce Fence',
  'birch_fence': 'Birch Fence',
  'jungle_fence': 'Jungle Fence',
  'acacia_fence': 'Acacia Fence',
  'dark_oak_fence': 'Dark Oak Fence',
  'crimson_fence': 'Crimson Fence',
  'warped_fence': 'Warped Fence',
  'nether_brick_fence': 'Nether Brick Fence',
  'oak_fence_gate': 'Oak Fence Gate',
  'spruce_fence_gate': 'Spruce Fence Gate',
  'birch_fence_gate': 'Birch Fence Gate',
  'jungle_fence_gate': 'Jungle Fence Gate',
  'acacia_fence_gate': 'Acacia Fence Gate',
  'dark_oak_fence_gate': 'Dark Oak Fence Gate',
  'crimson_fence_gate': 'Crimson Fence Gate',
  'warped_fence_gate': 'Warped Fence Gate',
  
  // Slabs
  'oak_slab': 'Oak Slab',
  'spruce_slab': 'Spruce Slab',
  'birch_slab': 'Birch Slab',
  'jungle_slab': 'Jungle Slab',
  'acacia_slab': 'Acacia Slab',
  'dark_oak_slab': 'Dark Oak Slab',
  'crimson_slab': 'Crimson Slab',
  'warped_slab': 'Warped Slab',
  'stone_slab': 'Stone Slab',
  'smooth_stone_slab': 'Smooth Stone Slab',
  'cobblestone_slab': 'Cobblestone Slab',
  'stone_brick_slab': 'Stone Brick Slab',
  'brick_slab': 'Brick Slab',
  'sandstone_slab': 'Sandstone Slab',
  'red_sandstone_slab': 'Red Sandstone Slab',
  'quartz_slab': 'Quartz Slab',
  'prismarine_slab': 'Prismarine Slab',
  'prismarine_brick_slab': 'Prismarine Brick Slab',
  'dark_prismarine_slab': 'Dark Prismarine Slab',
  'nether_brick_slab': 'Nether Brick Slab',
  'red_nether_brick_slab': 'Red Nether Brick Slab',
  'blackstone_slab': 'Blackstone Slab',
  'polished_blackstone_slab': 'Polished Blackstone Slab',
  'polished_blackstone_brick_slab': 'Polished Blackstone Brick Slab',
  'deepslate_brick_slab': 'Deepslate Brick Slab',
  'deepslate_tile_slab': 'Deepslate Tile Slab',
  
  // Stairs
  'oak_stairs': 'Oak Stairs',
  'spruce_stairs': 'Spruce Stairs',
  'birch_stairs': 'Birch Stairs',
  'jungle_stairs': 'Jungle Stairs',
  'acacia_stairs': 'Acacia Stairs',
  'dark_oak_stairs': 'Dark Oak Stairs',
  'crimson_stairs': 'Crimson Stairs',
  'warped_stairs': 'Warped Stairs',
  'stone_stairs': 'Stone Stairs',
  'cobblestone_stairs': 'Cobblestone Stairs',
  'stone_brick_stairs': 'Stone Brick Stairs',
  'brick_stairs': 'Brick Stairs',
  'sandstone_stairs': 'Sandstone Stairs',
  'red_sandstone_stairs': 'Red Sandstone Stairs',
  'quartz_stairs': 'Quartz Stairs',
  'prismarine_stairs': 'Prismarine Stairs',
  'prismarine_brick_stairs': 'Prismarine Brick Stairs',
  'dark_prismarine_stairs': 'Dark Prismarine Stairs',
  'nether_brick_stairs': 'Nether Brick Stairs',
  'red_nether_brick_stairs': 'Red Nether Brick Stairs',
  'blackstone_stairs': 'Blackstone Stairs',
  'polished_blackstone_stairs': 'Polished Blackstone Stairs',
  'polished_blackstone_brick_stairs': 'Polished Blackstone Brick Stairs',
  'deepslate_brick_stairs': 'Deepslate Brick Stairs',
  'deepslate_tile_stairs': 'Deepslate Tile Stairs',
  
  // Walls
  'cobblestone_wall': 'Cobblestone Wall',
  'mossy_cobblestone_wall': 'Mossy Cobblestone Wall',
  'stone_brick_wall': 'Stone Brick Wall',
  'mossy_stone_brick_wall': 'Mossy Stone Brick Wall',
  'brick_wall': 'Brick Wall',
  'sandstone_wall': 'Sandstone Wall',
  'red_sandstone_wall': 'Red Sandstone Wall',
  'prismarine_wall': 'Prismarine Wall',
  'nether_brick_wall': 'Nether Brick Wall',
  'red_nether_brick_wall': 'Red Nether Brick Wall',
  'blackstone_wall': 'Blackstone Wall',
  'polished_blackstone_wall': 'Polished Blackstone Wall',
  'polished_blackstone_brick_wall': 'Polished Blackstone Brick Wall',
  'deepslate_brick_wall': 'Deepslate Brick Wall',
  'deepslate_tile_wall': 'Deepslate Tile Wall',
  
  // Lighting
  'torch': 'Torch',
  'wall_torch': 'Torch',
  'soul_torch': 'Soul Torch',
  'soul_wall_torch': 'Soul Torch',
  'lantern': 'Lantern',
  'soul_lantern': 'Soul Lantern',
  'sea_lantern': 'Sea Lantern',
  'glowstone': 'Glowstone',
  'shroomlight': 'Shroomlight',
  'end_rod': 'End Rod',
  'jack_o_lantern': 'Jack o\'Lantern',
  'campfire': 'Campfire',
  'soul_campfire': 'Soul Campfire',
  
  // Ice
  'ice': 'Ice',
  'packed_ice': 'Packed Ice',
  'blue_ice': 'Blue Ice',
  'frosted_ice': 'Frosted Ice',
  
  // Nether blocks
  'netherrack': 'Netherrack',
  'nether_bricks': 'Nether Bricks',
  'red_nether_bricks': 'Red Nether Bricks',
  'chiseled_nether_bricks': 'Chiseled Nether Bricks',
  'cracked_nether_bricks': 'Cracked Nether Bricks',
  'soul_sand': 'Soul Sand',
  'soul_soil': 'Soul Soil',
  'basalt': 'Basalt',
  'polished_basalt': 'Polished Basalt',
  'smooth_basalt': 'Smooth Basalt',
  'blackstone': 'Blackstone',
  'polished_blackstone': 'Polished Blackstone',
  'polished_blackstone_bricks': 'Polished Blackstone Bricks',
  'chiseled_polished_blackstone': 'Chiseled Polished Blackstone',
  'cracked_polished_blackstone_bricks': 'Cracked Polished Blackstone Bricks',
  'gilded_blackstone': 'Gilded Blackstone',
  'crying_obsidian': 'Crying Obsidian',
  'obsidian': 'Obsidian',
  'magma_block': 'Magma Block',
  'nether_wart_block': 'Nether Wart Block',
  'warped_wart_block': 'Warped Wart Block',
  
  // End blocks
  'end_stone': 'End Stone',
  'end_stone_bricks': 'End Stone Bricks',
  'purpur_block': 'Purpur Block',
  'purpur_pillar': 'Purpur Pillar',
  'chorus_plant': 'Chorus Plant',
  'chorus_flower': 'Chorus Flower',
  
  // Prismarine
  'prismarine': 'Prismarine',
  'prismarine_bricks': 'Prismarine Bricks',
  'dark_prismarine': 'Dark Prismarine',
  
  // Quartz
  'quartz_block': 'Block of Quartz',
  'smooth_quartz': 'Smooth Quartz',
  'quartz_bricks': 'Quartz Bricks',
  'quartz_pillar': 'Quartz Pillar',
  'chiseled_quartz_block': 'Chiseled Quartz Block',
  
  // Bricks
  'bricks': 'Bricks',
  'mud_bricks': 'Mud Bricks',
  'packed_mud': 'Packed Mud',
  
  // Clay
  'clay': 'Clay',
  
  // Tools - Iron
  'iron_pickaxe': 'Iron Pickaxe',
  'iron_axe': 'Iron Axe',
  'iron_shovel': 'Iron Shovel',
  'iron_hoe': 'Iron Hoe',
  'iron_sword': 'Iron Sword',
  
  // Tools - Diamond
  'diamond_pickaxe': 'Diamond Pickaxe',
  'diamond_axe': 'Diamond Axe',
  'diamond_shovel': 'Diamond Shovel',
  'diamond_hoe': 'Diamond Hoe',
  'diamond_sword': 'Diamond Sword',
  
  // Tools - Netherite
  'netherite_pickaxe': 'Netherite Pickaxe',
  'netherite_axe': 'Netherite Axe',
  'netherite_shovel': 'Netherite Shovel',
  'netherite_hoe': 'Netherite Hoe',
  'netherite_sword': 'Netherite Sword',
  
  // Tools - Stone
  'stone_pickaxe': 'Stone Pickaxe',
  'stone_axe': 'Stone Axe',
  'stone_shovel': 'Stone Shovel',
  'stone_hoe': 'Stone Hoe',
  'stone_sword': 'Stone Sword',
  
  // Tools - Wooden
  'wooden_pickaxe': 'Wooden Pickaxe',
  'wooden_axe': 'Wooden Axe',
  'wooden_shovel': 'Wooden Shovel',
  'wooden_hoe': 'Wooden Hoe',
  'wooden_sword': 'Wooden Sword',
  
  // Tools - Golden
  'golden_pickaxe': 'Golden Pickaxe',
  'golden_axe': 'Golden Axe',
  'golden_shovel': 'Golden Shovel',
  'golden_hoe': 'Golden Hoe',
  'golden_sword': 'Golden Sword',
  
  // Armor - Iron
  'iron_helmet': 'Iron Helmet',
  'iron_chestplate': 'Iron Chestplate',
  'iron_leggings': 'Iron Leggings',
  'iron_boots': 'Iron Boots',
  
  // Armor - Diamond
  'diamond_helmet': 'Diamond Helmet',
  'diamond_chestplate': 'Diamond Chestplate',
  'diamond_leggings': 'Diamond Leggings',
  'diamond_boots': 'Diamond Boots',
  
  // Armor - Netherite
  'netherite_helmet': 'Netherite Helmet',
  'netherite_chestplate': 'Netherite Chestplate',
  'netherite_leggings': 'Netherite Leggings',
  'netherite_boots': 'Netherite Boots',
  
  // Armor - Golden
  'golden_helmet': 'Golden Helmet',
  'golden_chestplate': 'Golden Chestplate',
  'golden_leggings': 'Golden Leggings',
  'golden_boots': 'Golden Boots',
  
  // Armor - Leather
  'leather_helmet': 'Leather Cap',
  'leather_chestplate': 'Leather Tunic',
  'leather_leggings': 'Leather Pants',
  'leather_boots': 'Leather Boots',
  
  // Armor - Chainmail
  'chainmail_helmet': 'Chainmail Helmet',
  'chainmail_chestplate': 'Chainmail Chestplate',
  'chainmail_leggings': 'Chainmail Leggings',
  'chainmail_boots': 'Chainmail Boots',
  
  // Weapons and combat
  'bow': 'Bow',
  'crossbow': 'Crossbow',
  'arrow': 'Arrow',
  'spectral_arrow': 'Spectral Arrow',
  'tipped_arrow': 'Tipped Arrow',
  'shield': 'Shield',
  'trident': 'Trident',
  'elytra': 'Elytra',
  
  // Food - Raw
  'apple': 'Apple',
  'golden_apple': 'Golden Apple',
  'enchanted_golden_apple': 'Enchanted Golden Apple',
  'beef': 'Raw Beef',
  'porkchop': 'Raw Porkchop',
  'mutton': 'Raw Mutton',
  'chicken': 'Raw Chicken',
  'rabbit': 'Raw Rabbit',
  'cod': 'Raw Cod',
  'salmon': 'Raw Salmon',
  'tropical_fish': 'Tropical Fish',
  'pufferfish': 'Pufferfish',
  'potato': 'Potato',
  'carrot': 'Carrot',
  'beetroot': 'Beetroot',
  'melon_slice': 'Melon Slice',
  'sweet_berries': 'Sweet Berries',
  'glow_berries': 'Glow Berries',
  
  // Food - Cooked
  'cooked_beef': 'Cooked Beef',
  'cooked_porkchop': 'Cooked Porkchop',
  'cooked_mutton': 'Cooked Mutton',
  'cooked_chicken': 'Cooked Chicken',
  'cooked_rabbit': 'Cooked Rabbit',
  'cooked_cod': 'Cooked Cod',
  'cooked_salmon': 'Cooked Salmon',
  'baked_potato': 'Baked Potato',
  'bread': 'Bread',
  'cookie': 'Cookie',
  'cake': 'Cake',
  'pumpkin_pie': 'Pumpkin Pie',
  'rabbit_stew': 'Rabbit Stew',
  'mushroom_stew': 'Mushroom Stew',
  'beetroot_soup': 'Beetroot Soup',
  'suspicious_stew': 'Suspicious Stew',
  'dried_kelp': 'Dried Kelp',
  'honey_bottle': 'Honey Bottle',
  
  // Plants and crops
  'wheat': 'Wheat',
  'wheat_seeds': 'Wheat Seeds',
  'beetroot_seeds': 'Beetroot Seeds',
  'melon_seeds': 'Melon Seeds',
  'pumpkin_seeds': 'Pumpkin Seeds',
  'cocoa_beans': 'Cocoa Beans',
  'nether_wart': 'Nether Wart',
  'sugar_cane': 'Sugar Cane',
  'sugar': 'Sugar',
  'bamboo': 'Bamboo',
  'cactus': 'Cactus',
  'kelp': 'Kelp',
  'vine': 'Vine',
  'lily_pad': 'Lily Pad',
  'sea_pickle': 'Sea Pickle',
  
  // Flowers
  'dandelion': 'Dandelion',
  'poppy': 'Poppy',
  'blue_orchid': 'Blue Orchid',
  'allium': 'Allium',
  'azure_bluet': 'Azure Bluet',
  'red_tulip': 'Red Tulip',
  'orange_tulip': 'Orange Tulip',
  'white_tulip': 'White Tulip',
  'pink_tulip': 'Pink Tulip',
  'oxeye_daisy': 'Oxeye Daisy',
  'cornflower': 'Cornflower',
  'lily_of_the_valley': 'Lily of the Valley',
  'wither_rose': 'Wither Rose',
  'sunflower': 'Sunflower',
  'lilac': 'Lilac',
  'rose_bush': 'Rose Bush',
  'peony': 'Peony',
  'torchflower': 'Torchflower',
  'pitcher_plant': 'Pitcher Plant',
  
  // Trees and leaves
  'oak_leaves': 'Oak Leaves',
  'spruce_leaves': 'Spruce Leaves',
  'birch_leaves': 'Birch Leaves',
  'jungle_leaves': 'Jungle Leaves',
  'acacia_leaves': 'Acacia Leaves',
  'dark_oak_leaves': 'Dark Oak Leaves',
  'azalea_leaves': 'Azalea Leaves',
  'flowering_azalea_leaves': 'Flowering Azalea Leaves',
  'cherry_leaves': 'Cherry Leaves',
  'mangrove_leaves': 'Mangrove Leaves',
  'oak_sapling': 'Oak Sapling',
  'spruce_sapling': 'Spruce Sapling',
  'birch_sapling': 'Birch Sapling',
  'jungle_sapling': 'Jungle Sapling',
  'acacia_sapling': 'Acacia Sapling',
  'dark_oak_sapling': 'Dark Oak Sapling',
  'cherry_sapling': 'Cherry Sapling',
  'mangrove_propagule': 'Mangrove Propagule',
  'azalea': 'Azalea',
  'flowering_azalea': 'Flowering Azalea',
  
  // Mushrooms
  'red_mushroom': 'Red Mushroom',
  'brown_mushroom': 'Brown Mushroom',
  'red_mushroom_block': 'Red Mushroom Block',
  'brown_mushroom_block': 'Brown Mushroom Block',
  'mushroom_stem': 'Mushroom Stem',
  
  // Crops blocks
  'pumpkin': 'Pumpkin',
  'carved_pumpkin': 'Carved Pumpkin',
  'melon': 'Melon',
  'hay_block': 'Hay Bale',
  
  // Transport
  'minecart': 'Minecart',
  'chest_minecart': 'Chest Minecart',
  'hopper_minecart': 'Hopper Minecart',
  'furnace_minecart': 'Furnace Minecart',
  'tnt_minecart': 'TNT Minecart',
  'oak_boat': 'Oak Boat',
  'spruce_boat': 'Spruce Boat',
  'birch_boat': 'Birch Boat',
  'jungle_boat': 'Jungle Boat',
  'acacia_boat': 'Acacia Boat',
  'dark_oak_boat': 'Dark Oak Boat',
  'cherry_boat': 'Cherry Boat',
  'mangrove_boat': 'Mangrove Boat',
  'bamboo_raft': 'Bamboo Raft',
  'rail': 'Rail',
  'powered_rail': 'Powered Rail',
  'detector_rail': 'Detector Rail',
  'activator_rail': 'Activator Rail',
  'saddle': 'Saddle',
  'lead': 'Lead',
  'name_tag': 'Name Tag',
  
  // Buckets
  'bucket': 'Bucket',
  'water_bucket': 'Water Bucket',
  'lava_bucket': 'Lava Bucket',
  'milk_bucket': 'Milk Bucket',
  'powder_snow_bucket': 'Powder Snow Bucket',
  'axolotl_bucket': 'Bucket of Axolotl',
  'cod_bucket': 'Bucket of Cod',
  'salmon_bucket': 'Bucket of Salmon',
  'tropical_fish_bucket': 'Bucket of Tropical Fish',
  'pufferfish_bucket': 'Bucket of Pufferfish',
  'tadpole_bucket': 'Bucket of Tadpole',
  
  // Tools misc
  'stick': 'Stick',
  'flint_and_steel': 'Flint and Steel',
  'flint': 'Flint',
  'fishing_rod': 'Fishing Rod',
  'carrot_on_a_stick': 'Carrot on a Stick',
  'warped_fungus_on_a_stick': 'Warped Fungus on a Stick',
  'shears': 'Shears',
  'brush': 'Brush',
  'compass': 'Compass',
  'recovery_compass': 'Recovery Compass',
  'clock': 'Clock',
  'spyglass': 'Spyglass',
  'map': 'Map',
  'filled_map': 'Map',
  
  // Books
  'book': 'Book',
  'writable_book': 'Book and Quill',
  'written_book': 'Written Book',
  'enchanted_book': 'Enchanted Book',
  'knowledge_book': 'Knowledge Book',
  'bookshelf': 'Bookshelf',
  'chiseled_bookshelf': 'Chiseled Bookshelf',
  
  // Brewing
  'glass_bottle': 'Glass Bottle',
  'potion': 'Potion',
  'splash_potion': 'Splash Potion',
  'lingering_potion': 'Lingering Potion',
  'experience_bottle': 'Experience Bottle',
  'blaze_rod': 'Blaze Rod',
  'blaze_powder': 'Blaze Powder',
  'magma_cream': 'Magma Cream',
  'ghast_tear': 'Ghast Tear',
  'fermented_spider_eye': 'Fermented Spider Eye',
  'spider_eye': 'Spider Eye',
  'glistering_melon_slice': 'Glistering Melon Slice',
  'rabbit_foot': 'Rabbit Foot',
  'dragon_breath': 'Dragon\'s Breath',
  'phantom_membrane': 'Phantom Membrane',
  
  // Ender items
  'ender_pearl': 'Ender Pearl',
  'ender_eye': 'Eye of Ender',
  'end_crystal': 'End Crystal',
  'chorus_fruit': 'Chorus Fruit',
  'popped_chorus_fruit': 'Popped Chorus Fruit',
  
  // Fireworks
  'firework_rocket': 'Firework Rocket',
  'firework_star': 'Firework Star',
  'gunpowder': 'Gunpowder',
  
  // Dyes
  'white_dye': 'White Dye',
  'orange_dye': 'Orange Dye',
  'magenta_dye': 'Magenta Dye',
  'light_blue_dye': 'Light Blue Dye',
  'yellow_dye': 'Yellow Dye',
  'lime_dye': 'Lime Dye',
  'pink_dye': 'Pink Dye',
  'gray_dye': 'Gray Dye',
  'light_gray_dye': 'Light Gray Dye',
  'cyan_dye': 'Cyan Dye',
  'purple_dye': 'Purple Dye',
  'blue_dye': 'Blue Dye',
  'brown_dye': 'Brown Dye',
  'green_dye': 'Green Dye',
  'red_dye': 'Red Dye',
  'black_dye': 'Black Dye',
  'ink_sac': 'Ink Sac',
  'glow_ink_sac': 'Glow Ink Sac',
  'bone_meal': 'Bone Meal',
  'bone': 'Bone',
  'bone_block': 'Bone Block',
  
  // Misc blocks
  'slime_block': 'Slime Block',
  'honey_block': 'Honey Block',
  'honeycomb_block': 'Honeycomb Block',
  'honeycomb': 'Honeycomb',
  'sponge': 'Sponge',
  'wet_sponge': 'Wet Sponge',
  'cobweb': 'Cobweb',
  'string': 'String',
  'ladder': 'Ladder',
  'scaffolding': 'Scaffolding',
  'chain': 'Chain',
  'iron_bars': 'Iron Bars',
  'lightning_rod': 'Lightning Rod',
  'bell': 'Bell',
  
  // Beds
  'white_bed': 'White Bed',
  'orange_bed': 'Orange Bed',
  'magenta_bed': 'Magenta Bed',
  'light_blue_bed': 'Light Blue Bed',
  'yellow_bed': 'Yellow Bed',
  'lime_bed': 'Lime Bed',
  'pink_bed': 'Pink Bed',
  'gray_bed': 'Gray Bed',
  'light_gray_bed': 'Light Gray Bed',
  'cyan_bed': 'Cyan Bed',
  'purple_bed': 'Purple Bed',
  'blue_bed': 'Blue Bed',
  'brown_bed': 'Brown Bed',
  'green_bed': 'Green Bed',
  'red_bed': 'Red Bed',
  'black_bed': 'Black Bed',
  
  // Banners
  'white_banner': 'White Banner',
  'orange_banner': 'Orange Banner',
  'magenta_banner': 'Magenta Banner',
  'light_blue_banner': 'Light Blue Banner',
  'yellow_banner': 'Yellow Banner',
  'lime_banner': 'Lime Banner',
  'pink_banner': 'Pink Banner',
  'gray_banner': 'Gray Banner',
  'light_gray_banner': 'Light Gray Banner',
  'cyan_banner': 'Cyan Banner',
  'purple_banner': 'Purple Banner',
  'blue_banner': 'Blue Banner',
  'brown_banner': 'Brown Banner',
  'green_banner': 'Green Banner',
  'red_banner': 'Red Banner',
  'black_banner': 'Black Banner',
  
  // Carpets
  'white_carpet': 'White Carpet',
  'orange_carpet': 'Orange Carpet',
  'magenta_carpet': 'Magenta Carpet',
  'light_blue_carpet': 'Light Blue Carpet',
  'yellow_carpet': 'Yellow Carpet',
  'lime_carpet': 'Lime Carpet',
  'pink_carpet': 'Pink Carpet',
  'gray_carpet': 'Gray Carpet',
  'light_gray_carpet': 'Light Gray Carpet',
  'cyan_carpet': 'Cyan Carpet',
  'purple_carpet': 'Purple Carpet',
  'blue_carpet': 'Blue Carpet',
  'brown_carpet': 'Brown Carpet',
  'green_carpet': 'Green Carpet',
  'red_carpet': 'Red Carpet',
  'black_carpet': 'Black Carpet',
  'moss_carpet': 'Moss Carpet',
  
  // Signs
  'oak_sign': 'Oak Sign',
  'spruce_sign': 'Spruce Sign',
  'birch_sign': 'Birch Sign',
  'jungle_sign': 'Jungle Sign',
  'acacia_sign': 'Acacia Sign',
  'dark_oak_sign': 'Dark Oak Sign',
  'crimson_sign': 'Crimson Sign',
  'warped_sign': 'Warped Sign',
  'mangrove_sign': 'Mangrove Sign',
  'cherry_sign': 'Cherry Sign',
  'bamboo_sign': 'Bamboo Sign',
  'oak_hanging_sign': 'Oak Hanging Sign',
  'spruce_hanging_sign': 'Spruce Hanging Sign',
  'birch_hanging_sign': 'Birch Hanging Sign',
  'jungle_hanging_sign': 'Jungle Hanging Sign',
  'acacia_hanging_sign': 'Acacia Hanging Sign',
  'dark_oak_hanging_sign': 'Dark Oak Hanging Sign',
  'crimson_hanging_sign': 'Crimson Hanging Sign',
  'warped_hanging_sign': 'Warped Hanging Sign',
  'mangrove_hanging_sign': 'Mangrove Hanging Sign',
  'cherry_hanging_sign': 'Cherry Hanging Sign',
  'bamboo_hanging_sign': 'Bamboo Hanging Sign',
  
  // Item frames and paintings
  'item_frame': 'Item Frame',
  'glow_item_frame': 'Glow Item Frame',
  'painting': 'Painting',
  'armor_stand': 'Armor Stand',
  
  // Skulls
  'skeleton_skull': 'Skeleton Skull',
  'wither_skeleton_skull': 'Wither Skeleton Skull',
  'zombie_head': 'Zombie Head',
  'player_head': 'Player Head',
  'creeper_head': 'Creeper Head',
  'dragon_head': 'Dragon Head',
  'piglin_head': 'Piglin Head',
  
  // Misc items
  'paper': 'Paper',
  'leather': 'Leather',
  'rabbit_hide': 'Rabbit Hide',
  'feather': 'Feather',
  'egg': 'Egg',
  'snowball': 'Snowball',
  'slime_ball': 'Slimeball',
  'clay_ball': 'Clay Ball',
  'prismarine_shard': 'Prismarine Shard',
  'prismarine_crystals': 'Prismarine Crystals',
  'nautilus_shell': 'Nautilus Shell',
  'heart_of_the_sea': 'Heart of the Sea',
  'scute': 'Scute',
  'turtle_helmet': 'Turtle Shell',
  'totem_of_undying': 'Totem of Undying',
  'nether_star': 'Nether Star',
  'shulker_shell': 'Shulker Shell',
  'amethyst_shard': 'Amethyst Shard',
  'echo_shard': 'Echo Shard',
  'disc_fragment_5': 'Disc Fragment',
  
  // Copper variants
  'cut_copper': 'Cut Copper',
  'exposed_copper': 'Exposed Copper',
  'weathered_copper': 'Weathered Copper',
  'oxidized_copper': 'Oxidized Copper',
  'waxed_copper_block': 'Waxed Block of Copper',
  'waxed_exposed_copper': 'Waxed Exposed Copper',
  'waxed_weathered_copper': 'Waxed Weathered Copper',
  'waxed_oxidized_copper': 'Waxed Oxidized Copper',
  'cut_copper_stairs': 'Cut Copper Stairs',
  'cut_copper_slab': 'Cut Copper Slab',
  'copper_grate': 'Copper Grate',
  'copper_bulb': 'Copper Bulb',
  'copper_door': 'Copper Door',
  'copper_trapdoor': 'Copper Trapdoor',
  
  // Amethyst
  'amethyst_block': 'Block of Amethyst',
  'budding_amethyst': 'Budding Amethyst',
  'amethyst_cluster': 'Amethyst Cluster',
  'large_amethyst_bud': 'Large Amethyst Bud',
  'medium_amethyst_bud': 'Medium Amethyst Bud',
  'small_amethyst_bud': 'Small Amethyst Bud',
  'calcite': 'Calcite',
  'tuff': 'Tuff',
  'dripstone_block': 'Dripstone Block',
  'pointed_dripstone': 'Pointed Dripstone',
  
  // Moss and sculk
  'moss_block': 'Moss Block',
  'sculk': 'Sculk',
  'sculk_vein': 'Sculk Vein',
  'sculk_catalyst': 'Sculk Catalyst',
  'sculk_shrieker': 'Sculk Shrieker',
  'sculk_sensor': 'Sculk Sensor',
  'calibrated_sculk_sensor': 'Calibrated Sculk Sensor',
  
  // Misc
  'snow_block': 'Snow Block',
  'snow': 'Snow',
  'powder_snow': 'Powder Snow',
  'water': 'Water',
  'lava': 'Lava',
  'fire': 'Fire',
  'soul_fire': 'Soul Fire',
  'spawner': 'Spawner',
  'trial_spawner': 'Trial Spawner',
  'vault': 'Vault',
  'decorated_pot': 'Decorated Pot',
  'flower_pot': 'Flower Pot',
  'skull': 'Skull',
  'candle': 'Candle',
  'white_candle': 'White Candle',
  
  // Glazed terracotta
  'white_glazed_terracotta': 'White Glazed Terracotta',
  'orange_glazed_terracotta': 'Orange Glazed Terracotta',
  'magenta_glazed_terracotta': 'Magenta Glazed Terracotta',
  'light_blue_glazed_terracotta': 'Light Blue Glazed Terracotta',
  'yellow_glazed_terracotta': 'Yellow Glazed Terracotta',
  'lime_glazed_terracotta': 'Lime Glazed Terracotta',
  'pink_glazed_terracotta': 'Pink Glazed Terracotta',
  'gray_glazed_terracotta': 'Gray Glazed Terracotta',
  'light_gray_glazed_terracotta': 'Light Gray Glazed Terracotta',
  'cyan_glazed_terracotta': 'Cyan Glazed Terracotta',
  'purple_glazed_terracotta': 'Purple Glazed Terracotta',
  'blue_glazed_terracotta': 'Blue Glazed Terracotta',
  'brown_glazed_terracotta': 'Brown Glazed Terracotta',
  'green_glazed_terracotta': 'Green Glazed Terracotta',
  'red_glazed_terracotta': 'Red Glazed Terracotta',
  'black_glazed_terracotta': 'Black Glazed Terracotta',
  
  // Concrete powder
  'white_concrete_powder': 'White Concrete Powder',
  'orange_concrete_powder': 'Orange Concrete Powder',
  'magenta_concrete_powder': 'Magenta Concrete Powder',
  'light_blue_concrete_powder': 'Light Blue Concrete Powder',
  'yellow_concrete_powder': 'Yellow Concrete Powder',
  'lime_concrete_powder': 'Lime Concrete Powder',
  'pink_concrete_powder': 'Pink Concrete Powder',
  'gray_concrete_powder': 'Gray Concrete Powder',
  'light_gray_concrete_powder': 'Light Gray Concrete Powder',
  'cyan_concrete_powder': 'Cyan Concrete Powder',
  'purple_concrete_powder': 'Purple Concrete Powder',
  'blue_concrete_powder': 'Blue Concrete Powder',
  'brown_concrete_powder': 'Brown Concrete Powder',
  'green_concrete_powder': 'Green Concrete Powder',
  'red_concrete_powder': 'Red Concrete Powder',
  'black_concrete_powder': 'Black Concrete Powder',
};

// Convert block ID to display name
const formatBlockName = (blockId: string): string => {
  const cleanId = blockId.split('[')[0].replace('minecraft:', '');
  
  // Check if we have a mapped name
  if (MINECRAFT_NAMES[cleanId]) {
    return MINECRAFT_NAMES[cleanId];
  }
  
  // Fallback: convert underscores to spaces and capitalize
  const name = cleanId.replace(/_/g, ' ');
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Parse .litematic format using the dedicated library for accurate counts
const parseLitematic = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    const litematic = new Litematic(buffer);
    const paletteWithCount = await litematic.getBlockPaletteWithCount();
    
    const materials: MaterialItem[] = [];
    
    for (const key of Object.keys(paletteWithCount)) {
      const item = paletteWithCount[key];
      const blockId = item.block;
      
      if (blockId === 'minecraft:air' || blockId === 'air') continue;
      
      const cleanBlockId = blockId.split('[')[0];
      
      materials.push({
        blockId: cleanBlockId,
        displayName: formatBlockName(cleanBlockId),
        quantity: item.count,
      });
    }
    
    return materials.sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing litematic with library:', error);
    throw new Error('Failed to parse litematic file');
  }
};

// Simple NBT tag types
const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_SHORT = 2;
const TAG_INT = 3;
const TAG_LONG = 4;
const TAG_FLOAT = 5;
const TAG_DOUBLE = 6;
const TAG_BYTE_ARRAY = 7;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;
const TAG_INT_ARRAY = 11;
const TAG_LONG_ARRAY = 12;

class NBTReader {
  private view: DataView;
  private offset: number = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
  }

  readByte(): number {
    return this.view.getInt8(this.offset++);
  }

  readUByte(): number {
    return this.view.getUint8(this.offset++);
  }

  readShort(): number {
    const val = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return val;
  }

  readInt(): number {
    const val = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readLong(): bigint {
    const val = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return val;
  }

  readFloat(): number {
    const val = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readDouble(): number {
    const val = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return val;
  }

  readString(): string {
    const length = this.readShort();
    const bytes = new Uint8Array(this.view.buffer, this.offset, length);
    this.offset += length;
    return new TextDecoder('utf-8').decode(bytes);
  }

  readByteArray(): number[] {
    const length = this.readInt();
    const arr: number[] = [];
    for (let i = 0; i < length; i++) {
      arr.push(this.readByte());
    }
    return arr;
  }

  readIntArray(): number[] {
    const length = this.readInt();
    const arr: number[] = [];
    for (let i = 0; i < length; i++) {
      arr.push(this.readInt());
    }
    return arr;
  }

  readTag(tagType: number): any {
    switch (tagType) {
      case TAG_END: return null;
      case TAG_BYTE: return this.readByte();
      case TAG_SHORT: return this.readShort();
      case TAG_INT: return this.readInt();
      case TAG_LONG: return Number(this.readLong());
      case TAG_FLOAT: return this.readFloat();
      case TAG_DOUBLE: return this.readDouble();
      case TAG_BYTE_ARRAY: return this.readByteArray();
      case TAG_STRING: return this.readString();
      case TAG_LIST: {
        const listType = this.readByte();
        const length = this.readInt();
        const list: any[] = [];
        for (let i = 0; i < length; i++) {
          list.push(this.readTag(listType));
        }
        return list;
      }
      case TAG_COMPOUND: return this.readCompound();
      case TAG_INT_ARRAY: return this.readIntArray();
      case TAG_LONG_ARRAY: {
        const length = this.readInt();
        const arr: number[] = [];
        for (let i = 0; i < length; i++) {
          arr.push(Number(this.readLong()));
        }
        return arr;
      }
      default:
        throw new Error(`Unknown NBT tag type: ${tagType}`);
    }
  }

  readCompound(): Record<string, any> {
    const result: Record<string, any> = {};
    while (true) {
      const tagType = this.readByte();
      if (tagType === TAG_END) break;
      const name = this.readString();
      result[name] = this.readTag(tagType);
    }
    return result;
  }

  parse(): { name: string; value: Record<string, any> } {
    const tagType = this.readByte();
    if (tagType !== TAG_COMPOUND) {
      throw new Error('NBT root must be a compound tag');
    }
    const name = this.readString();
    const value = this.readCompound();
    return { name, value };
  }
}

// Parse .schematic format (MCEdit - legacy)
const parseSchematic = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    let data: ArrayBuffer;
    
    try {
      const uint8 = new Uint8Array(buffer);
      const decompressed = pako.ungzip(uint8);
      data = decompressed.buffer;
    } catch {
      data = buffer;
    }
    
    const reader = new NBTReader(data);
    const nbtData = reader.parse().value;
    const materials: Record<string, number> = {};
    
    const blocks = nbtData?.Blocks as number[];
    
    if (!blocks || !Array.isArray(blocks)) {
      throw new Error('Invalid schematic format: no blocks found');
    }
    
    for (let i = 0; i < blocks.length; i++) {
      const blockId = blocks[i];
      if (blockId === 0) continue;
      
      const key = `block_${blockId}`;
      materials[key] = (materials[key] || 0) + 1;
    }
    
    return Object.entries(materials)
      .map(([blockId, quantity]) => ({
        blockId,
        displayName: blockId.replace('block_', 'Block #'),
        quantity,
      }))
      .sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing schematic:', error);
    throw new Error('Failed to parse schematic file');
  }
};

// Parse .schem format (Sponge/WorldEdit)
const parseSchem = async (buffer: ArrayBuffer): Promise<MaterialItem[]> => {
  try {
    let data: ArrayBuffer;
    
    try {
      const uint8 = new Uint8Array(buffer);
      const decompressed = pako.ungzip(uint8);
      data = decompressed.buffer;
    } catch {
      data = buffer;
    }
    
    const reader = new NBTReader(data);
    const nbtData = reader.parse().value;
    const materials: Record<string, number> = {};
    
    // Try Sponge Schematic v2/v3 format
    const schematic = nbtData?.Schematic || nbtData;
    const palette = schematic?.Palette as Record<string, number>;
    const blockData = (schematic?.BlockData || schematic?.Data) as number[];
    
    if (!palette || !blockData) {
      throw new Error('Invalid schem format: missing palette or block data');
    }
    
    // Create reverse palette (index -> block name)
    const reversePalette: Record<number, string> = {};
    for (const blockName of Object.keys(palette)) {
      const index = palette[blockName];
      reversePalette[index] = blockName;
    }
    
    // Count blocks using varint decoding
    let i = 0;
    while (i < blockData.length) {
      let value = 0;
      let shift = 0;
      
      while (i < blockData.length) {
        const byte = blockData[i++];
        value |= (byte & 0x7F) << shift;
        if ((byte & 0x80) === 0) break;
        shift += 7;
      }
      
      const blockName = reversePalette[value];
      if (blockName && blockName !== 'minecraft:air' && blockName !== 'air') {
        const cleanName = blockName.split('[')[0];
        materials[cleanName] = (materials[cleanName] || 0) + 1;
      }
    }
    
    return Object.entries(materials)
      .map(([blockId, quantity]) => ({
        blockId,
        displayName: formatBlockName(blockId),
        quantity,
      }))
      .sort((a, b) => b.quantity - a.quantity);
  } catch (error) {
    console.error('Error parsing schem:', error);
    throw new Error('Failed to parse schem file');
  }
};

// Extract build ID from schematic URL (looks for UUID pattern in URL)
const extractBuildIdFromUrl = (url: string): string | null => {
  // Match UUID pattern in the URL
  const uuidMatch = url.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  return uuidMatch ? uuidMatch[1] : null;
};

export const useSchematicParser = (
  schematicUrl: string | null | undefined,
  buildId?: string
): ParseResult => {
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const parseSchematicFile = useCallback(async (url: string, explicitBuildId?: string) => {
    setIsLoading(true);
    setError(null);
    setMaterials([]);

    // Try to get build ID from explicit param or extract from URL
    const resolvedBuildId = explicitBuildId || extractBuildIdFromUrl(url);

    // First, check if we have admin-edited individual material rows.
    // These take precedence over any parsed/cached JSONB so admin edits
    // immediately reflect on the public build page.
    if (resolvedBuildId) {
      const { data: rows } = await supabase
        .from('build_materials')
        .select('block_id, item_name, quantity, sort_order, manually_edited')
        .eq('build_id', resolvedBuildId)
        .not('block_id', 'is', null)
        .order('sort_order', { ascending: true });

      if (rows && rows.length > 0) {
        const mapped: MaterialItem[] = rows
          .filter((r: any) => r.block_id)
          .map((r: any) => ({
            blockId: r.block_id as string,
            displayName: (r.item_name as string) || (r.block_id as string),
            quantity: (r.quantity as number) || 0,
          }));
        if (mapped.length > 0) {
          setMaterials(mapped);
          setIsLoading(false);
          return;
        }
      }

      // Fall back to cached JSONB materials (legacy/parsed)
      const { data: cached } = await supabase
        .from('build_materials')
        .select('materials')
        .eq('build_id', resolvedBuildId)
        .maybeSingle();

      if (cached?.materials && Array.isArray(cached.materials) && cached.materials.length > 0) {
        setMaterials(cached.materials as unknown as MaterialItem[]);
        setIsLoading(false);
        return;
      }
    }

    try {
      // Fetch the schematic file
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch schematic file');
      }

      const buffer = await response.arrayBuffer();
      const fileName = url.toLowerCase();

      let parsedMaterials: MaterialItem[];

      if (fileName.includes('.litematic')) {
        parsedMaterials = await parseLitematic(buffer);
      } else if (fileName.includes('.schem')) {
        parsedMaterials = await parseSchem(buffer);
      } else if (fileName.includes('.schematic')) {
        parsedMaterials = await parseSchematic(buffer);
      } else {
        // Try to auto-detect format based on NBT structure
        try {
          parsedMaterials = await parseLitematic(buffer);
        } catch {
          try {
            parsedMaterials = await parseSchem(buffer);
          } catch {
            parsedMaterials = await parseSchematic(buffer);
          }
        }
      }

      setMaterials(parsedMaterials);

      // Cache parsed materials in Supabase (if we have a build ID and materials)
      if (resolvedBuildId && parsedMaterials.length > 0) {
        const totalBlocks = parsedMaterials.reduce((sum, item) => sum + item.quantity, 0);
        
        // Use upsert to handle both insert and update
        await supabase
          .from('build_materials')
          .upsert({
            build_id: resolvedBuildId,
            materials: parsedMaterials as unknown as Record<string, unknown>[],
            total_blocks: totalBlocks,
          } as any, { onConflict: 'build_id' });
      }
    } catch (err) {
      console.error('Schematic parsing error:', err);
      setError(err instanceof Error ? err.message : 'Unable to parse schematic');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (schematicUrl) {
      parseSchematicFile(schematicUrl, buildId);
    } else if (buildId) {
      // No schematic, but we still want any admin-edited materials
      (async () => {
        setIsLoading(true);
        const { data: rows } = await supabase
          .from('build_materials')
          .select('block_id, item_name, quantity, sort_order')
          .eq('build_id', buildId)
          .not('block_id', 'is', null)
          .order('sort_order', { ascending: true });
        const mapped: MaterialItem[] = (rows || [])
          .filter((r: any) => r.block_id)
          .map((r: any) => ({
            blockId: r.block_id as string,
            displayName: (r.item_name as string) || (r.block_id as string),
            quantity: (r.quantity as number) || 0,
          }));
        setMaterials(mapped);
        setIsLoading(false);
      })();
    }
  }, [schematicUrl, buildId, parseSchematicFile]);

  return { materials, error, isLoading };
};
