import { MinecraftMod, MinecraftShader, MinecraftModpack, EditorPick, ResourcePreviewImage, ShaderComparisonImage, AnimatedComparison } from '@/types/minecraft-resources';

// Local image imports for mods
import litematicaMaterialList from '@/assets/resources/litematica-material-list.webp';
import litematicaHud from '@/assets/resources/litematica-hud.webp';
import litematicaVerifier from '@/assets/resources/litematica-verifier.webp';
import litematicaHighlights from '@/assets/resources/litematica-highlights.webp';

import sodiumUnderwater from '@/assets/resources/sodium-underwater.webp';
import sodiumBiomeBlending from '@/assets/resources/sodium-biome-blending.webp';
import sodiumFluidRendering from '@/assets/resources/sodium-fluid-rendering.webp';
import sodiumShading from '@/assets/resources/sodium-shading.webp';

import irisSunset from '@/assets/resources/iris-sunset.webp';
import irisMountain from '@/assets/resources/iris-mountain.webp';

import distantHorizonsHero from '@/assets/resources/distant-horizons-hero.webp';
import distantHorizonsModded from '@/assets/resources/distant-horizons-modded.webp';
import distantHorizonsNether from '@/assets/resources/distant-horizons-nether.webp';
import distantHorizonsCliff from '@/assets/resources/distant-horizons-cliff.webp';

import axiomEditor from '@/assets/resources/axiom-editor.webp';
import axiomMove from '@/assets/resources/axiom-move.webp';
import axiomReplace from '@/assets/resources/axiom-replace.webp';
import axiomContext from '@/assets/resources/axiom-context.webp';

import effortlessBuildingHero from '@/assets/resources/effortless-building-hero.webp';

// New mod gallery images
import worldeditSelection from '@/assets/resources/worldedit-selection.webp';
import minihudOverlay from '@/assets/resources/minihud-overlay.webp';
import createContraption from '@/assets/resources/create-contraption.webp';
import replaymodCamera from '@/assets/resources/replaymod-camera.webp';
import journeymapFullscreen from '@/assets/resources/journeymap-fullscreen.webp';
import xaerosMinimap from '@/assets/resources/xaeros-minimap-view.webp';
import reiInterface from '@/assets/resources/rei-interface.webp';
import rethinkingVoxelsInterior from '@/assets/resources/rethinking-voxels-interior.webp';

// Local image imports for shaders
import complementaryHero from '@/assets/resources/complementary-hero.webp';
import complementaryLighting from '@/assets/resources/complementary-lighting.webp';
import complementaryWater from '@/assets/resources/complementary-water.webp';
import complementaryVillage from '@/assets/resources/complementary-village.webp';

import bslHero from '@/assets/resources/bsl-hero.webp';
import bslSunset from '@/assets/resources/bsl-sunset.webp';
import bslWater from '@/assets/resources/bsl-water.webp';
import bslBloom from '@/assets/resources/bsl-bloom.webp';

import nostalgiaHero from '@/assets/resources/nostalgia-hero.webp';
import nostalgiaSunset from '@/assets/resources/nostalgia-sunset.webp';
import nostalgiaMorning from '@/assets/resources/nostalgia-morning.webp';
import nostalgiaWater from '@/assets/resources/nostalgia-water.webp';

import sdvHero from '@/assets/resources/sdv-hero.webp';
import sdvGolden from '@/assets/resources/sdv-golden.webp';
import sdvNether from '@/assets/resources/sdv-nether.webp';
import sdvEnd from '@/assets/resources/sdv-end.webp';

import kappaHero from '@/assets/resources/kappa-hero.webp';
import kappaSunset from '@/assets/resources/kappa-sunset.webp';
import kappaWater from '@/assets/resources/kappa-water.webp';
import kappaClouds from '@/assets/resources/kappa-clouds.webp';

// Vanilla Minecraft comparison images (matched scenes)
import comparisonSceneVanilla from '@/assets/resources/comparison-scene-vanilla.webp';
import comparisonSceneComplementary from '@/assets/resources/comparison-scene-complementary.webp';
import comparisonBeachVanilla from '@/assets/resources/comparison-beach-vanilla.webp';
import comparisonSceneBsl from '@/assets/resources/comparison-scene-bsl.webp';
import comparisonSunsetVanilla from '@/assets/resources/comparison-sunset-vanilla.webp';
import comparisonUnderwaterVanilla from '@/assets/resources/comparison-underwater-vanilla.webp';
import comparisonUnderwaterKappa from '@/assets/resources/comparison-underwater-kappa.webp';

// Preview images organized by resource
const litematicaImages: ResourcePreviewImage[] = [
  { url: litematicaMaterialList, alt: 'Litematica material list screen showing required blocks', caption: 'Material List Screen' },
  { url: litematicaHud, alt: 'Litematica HUD displaying shopping list overlay', caption: 'Material List HUD' },
  { url: litematicaVerifier, alt: 'Litematica schematic verifier checking build accuracy', caption: 'Schematic Verifier' },
  { url: litematicaHighlights, alt: 'Litematica in-world highlights showing block placement', caption: 'Verifier Highlights' }
];

const sodiumImages: ResourcePreviewImage[] = [
  { url: sodiumUnderwater, alt: 'Sodium underwater lighting improvements in Minecraft', caption: 'Underwater Lighting' },
  { url: sodiumBiomeBlending, alt: 'Sodium biome blending with smooth gradients', caption: 'Biome Blending' },
  { url: sodiumFluidRendering, alt: 'Sodium fluid rendering with smooth water lighting', caption: 'Fluid Rendering' },
  { url: sodiumShading, alt: 'Sodium block shading improvements for smoother shadows', caption: 'Block Shading' }
];

const irisImages: ResourcePreviewImage[] = [
  { url: irisSunset, alt: 'Iris Shaders beautiful sunset with Complementary Shaders', caption: 'Sunset with Shaders' },
  { url: irisMountain, alt: 'Iris Shaders wide mountain vista in Minecraft', caption: 'Mountain Vista' }
];

const distantHorizonsImages: ResourcePreviewImage[] = [
  { url: distantHorizonsHero, alt: 'Distant Horizons showing far terrain render in Minecraft', caption: 'A Distant Horizon' },
  { url: distantHorizonsModded, alt: 'Distant Horizons with modded terrain generation', caption: 'Modded Terrain' },
  { url: distantHorizonsNether, alt: 'Distant Horizons nether cave support', caption: 'Nether Support' },
  { url: distantHorizonsCliff, alt: 'Distant Horizons cliffside view at 512 render distance', caption: 'Cliffside View' }
];

const axiomImages: ResourcePreviewImage[] = [
  { url: axiomEditor, alt: 'Axiom editor mode showing 3D editing tools', caption: 'Editor Mode' },
  { url: axiomContext, alt: 'Axiom builder context menu with capabilities', caption: 'Context Menu' },
  { url: axiomMove, alt: 'Axiom move builder tool demonstration', caption: 'Move Tool' },
  { url: axiomReplace, alt: 'Axiom replace mode for efficient block swapping', caption: 'Replace Mode' }
];

const effortlessBuildingImages: ResourcePreviewImage[] = [
  { url: effortlessBuildingHero, alt: 'Effortless Building radial menu showing build modes', caption: 'Build Modes Menu' }
];

// New mod gallery images
const worldeditImages: ResourcePreviewImage[] = [
  { url: worldeditSelection, alt: 'WorldEdit selection visualization with red and blue markers', caption: 'Selection Tool' }
];

const minihudImages: ResourcePreviewImage[] = [
  { url: minihudOverlay, alt: 'MiniHUD overlay showing coordinates, light level, and spawn sphere', caption: 'HUD Overlay' }
];

const createImages: ResourcePreviewImage[] = [
  { url: createContraption, alt: 'Create mod contraption with gears, trains, and steam automation', caption: 'Mechanical Factory' }
];

const replaymodImages: ResourcePreviewImage[] = [
  { url: replaymodCamera, alt: 'Replay Mod cinematic camera path around castle with timeline', caption: 'Camera Path Editor' }
];

const journeymapImages: ResourcePreviewImage[] = [
  { url: journeymapFullscreen, alt: 'JourneyMap fullscreen world map with waypoints and fog of war', caption: 'World Map View' }
];

const xaerosImages: ResourcePreviewImage[] = [
  { url: xaerosMinimap, alt: 'Xaeros Minimap in corner showing terrain, entities, and waypoints', caption: 'Minimap Display' }
];

const reiImages: ResourcePreviewImage[] = [
  { url: reiInterface, alt: 'REI recipe browser interface with item grid and crafting guide', caption: 'Recipe Browser' }
];

const rethinkingVoxelsImages: ResourcePreviewImage[] = [
  { url: rethinkingVoxelsInterior, alt: 'Rethinking Voxels path-traced interior with realistic light bouncing', caption: 'Global Illumination' }
];

const complementaryImages: ResourcePreviewImage[] = [
  { url: complementaryHero, alt: 'Complementary Reimagined shader sunset scene', caption: 'Stunning Sunset' },
  { url: complementaryLighting, alt: 'Complementary Reimagined volumetric lighting', caption: 'Volumetric Lighting' },
  { url: complementaryWater, alt: 'Complementary Reimagined water reflections', caption: 'Water Reflections' },
  { url: complementaryVillage, alt: 'Complementary Reimagined village scene', caption: 'Village Scene' }
];

const bslImages: ResourcePreviewImage[] = [
  { url: bslHero, alt: 'BSL Shaders colorful minecraft scene', caption: 'Vibrant Colors' },
  { url: bslSunset, alt: 'BSL Shaders sunset with bloom effects', caption: 'Sunset Bloom' },
  { url: bslWater, alt: 'BSL Shaders water reflections and lighting', caption: 'Water Effects' },
  { url: bslBloom, alt: 'BSL Shaders bloom and lighting effects', caption: 'Bloom Effects' }
];

const nostalgiaImages: ResourcePreviewImage[] = [
  { url: nostalgiaHero, alt: 'Nostalgia Shader scenic Minecraft landscape', caption: 'Classic Beauty' },
  { url: nostalgiaSunset, alt: 'Nostalgia Shader warm sunset lighting', caption: 'Warm Sunset' },
  { url: nostalgiaMorning, alt: 'Nostalgia Shader soft morning light', caption: 'Morning Light' },
  { url: nostalgiaWater, alt: 'Nostalgia Shader water reflections', caption: 'Water Effects' }
];

const sdvImages: ResourcePreviewImage[] = [
  { url: sdvHero, alt: 'Super Duper Vanilla shader four biome collage', caption: 'Four Wonders' },
  { url: sdvGolden, alt: 'Super Duper Vanilla golden hour lighting', caption: 'Golden Hour' },
  { url: sdvNether, alt: 'Super Duper Vanilla nether crimson forest', caption: 'Crimson Forest' },
  { url: sdvEnd, alt: 'Super Duper Vanilla end dimension nostalgia', caption: 'End Shores' }
];

const kappaImages: ResourcePreviewImage[] = [
  { url: kappaHero, alt: 'Kappa Shader realistic Minecraft landscape', caption: 'Realistic Vista' },
  { url: kappaSunset, alt: 'Kappa Shader atmospheric sunset scene', caption: 'Atmospheric Sunset' },
  { url: kappaWater, alt: 'Kappa Shader realistic water reflections', caption: 'Realistic Water' },
  { url: kappaClouds, alt: 'Kappa Shader procedural cloud layers', caption: 'Cloud Layers' }
];

// Comparison images for shaders (before/after with matching scenes)
const complementaryComparison: ShaderComparisonImage = {
  before: comparisonSceneVanilla,
  after: comparisonSceneComplementary,
  beforeAlt: 'Vanilla Minecraft forest with river and mountains - default graphics',
  afterAlt: 'Same scene with Complementary Reimagined shader - volumetric lighting and reflections',
  caption: 'Forest & River Comparison'
};

const bslComparison: ShaderComparisonImage = {
  before: comparisonBeachVanilla,
  after: comparisonSceneBsl,
  beforeAlt: 'Vanilla Minecraft beach sunset with simple lighting',
  afterAlt: 'Same beach scene with BSL Shaders - bloom, god rays, and vibrant colors',
  caption: 'Beach Sunset Comparison'
};

const nostalgiaComparison: ShaderComparisonImage = {
  before: comparisonSceneVanilla,
  after: nostalgiaHero,
  beforeAlt: 'Vanilla Minecraft landscape with default rendering',
  afterAlt: 'Nostalgia Shader enhanced landscape with subtle improvements',
  caption: 'Visual Enhancement Comparison'
};

const sdvComparison: ShaderComparisonImage = {
  before: comparisonSunsetVanilla,
  after: sdvGolden,
  beforeAlt: 'Vanilla Minecraft sunset with simple sky gradient',
  afterAlt: 'Super Duper Vanilla golden hour with enhanced sky colors',
  caption: 'Sunset & Sky Comparison'
};

const kappaComparison: ShaderComparisonImage = {
  before: comparisonUnderwaterVanilla,
  after: comparisonUnderwaterKappa,
  beforeAlt: 'Vanilla Minecraft underwater with basic blue tint',
  afterAlt: 'Same underwater scene with Kappa Shader - caustics, light rays, and realistic water',
  caption: 'Underwater Comparison'
};

// Placeholder for animated comparisons (to be populated with official GIFs when available)
// These can be sourced from shader developers' official showcases
const complementaryAnimated: AnimatedComparison = {
  url: '', // Placeholder - official animated comparison would go here
  alt: 'Complementary Reimagined day-night cycle animation',
  caption: 'Day-Night Cycle',
  effectType: 'day-night',
  duration: 10
};

const bslAnimated: AnimatedComparison = {
  url: '', // Placeholder - official animated comparison would go here
  alt: 'BSL Shaders weather effects animation',
  caption: 'Weather Effects',
  effectType: 'weather',
  duration: 8
};

export const minecraftMods: MinecraftMod[] = [
  {
    id: 'litematica',
    name: 'Litematica',
    description: 'The ultimate schematic mod for building. Create, save, and load schematics with holographic overlays.',
    category: 'building',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/litematica',
    thumbnailUrl: 'https://cdn.modrinth.com/data/bEpr0Arc/25b5529d7a3b030ac136a6ce879d8ed2a1aa4a8d.png',
    previewImages: litematicaImages,
    featured: true,
    popularity: 'high',
    tags: ['schematic', 'building', 'utility']
  },
  {
    id: 'worldedit',
    name: 'WorldEdit',
    description: 'Powerful in-game map editor. Copy, paste, terraform, and modify terrain on massive scales.',
    category: 'building',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/worldedit',
    thumbnailUrl: 'https://cdn.modrinth.com/data/1u6JkXh5/icon.png',
    previewImages: worldeditImages,
    featured: true,
    popularity: 'high',
    tags: ['editing', 'terrain', 'building']
  },
  {
    id: 'axiom',
    name: 'Axiom',
    description: 'Next-generation building mod with sculpting, terrain brushes, and real-time editing tools.',
    category: 'building',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/axiom',
    thumbnailUrl: 'https://cdn.modrinth.com/data/N6n5dqoA/dd175669d5ac228dc00453d13528ad26c1f056ac.png',
    previewImages: axiomImages,
    featured: true,
    popularity: 'high',
    tags: ['sculpting', 'terrain', 'professional']
  },
  {
    id: 'sodium',
    name: 'Sodium',
    description: 'Massive performance boost for Minecraft. Essential for smooth gameplay while building.',
    category: 'performance',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/sodium',
    thumbnailUrl: 'https://cdn.modrinth.com/data/AANobbMI/295862f4724dc3f78df3447ad6072b2dcd3ef0c9_96.webp',
    previewImages: sodiumImages,
    featured: true,
    popularity: 'high',
    tags: ['performance', 'optimization', 'fps']
  },
  {
    id: 'iris',
    name: 'Iris Shaders',
    description: 'Shader loader for Fabric. Use shaders with Sodium for best performance and visuals.',
    category: 'visual',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/iris',
    thumbnailUrl: 'https://cdn.modrinth.com/data/YL57xq9U/18d0e7f076d3d6ed5bedd472b853909aac5da202_96.webp',
    previewImages: irisImages,
    featured: true,
    popularity: 'high',
    tags: ['shaders', 'graphics', 'performance']
  },
  {
    id: 'minihud',
    name: 'MiniHUD',
    description: 'Configurable HUD with coordinates, FPS, light level, and spawn sphere overlays.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/minihud',
    thumbnailUrl: 'https://cdn.modrinth.com/data/4EBEJxjr/icon.png',
    previewImages: minihudImages,
    featured: false,
    popularity: 'high',
    tags: ['hud', 'coordinates', 'utility']
  },
  {
    id: 'tweakeroo',
    name: 'Tweakeroo',
    description: 'Quality of life tweaks including freecam, hand restock, and flexible block placement.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/tweakeroo',
    thumbnailUrl: 'https://cdn.modrinth.com/data/vMWL2O7r/icon.png',
    featured: false,
    popularity: 'medium',
    tags: ['tweaks', 'utility', 'building']
  },
  {
    id: 'replaymod',
    name: 'Replay Mod',
    description: 'Record, replay, and render cinematics of your builds. Perfect for content creators.',
    category: 'visual',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/replaymod',
    thumbnailUrl: 'https://cdn.modrinth.com/data/Nv2fQJo5/icon.png',
    previewImages: replaymodImages,
    featured: true,
    popularity: 'high',
    tags: ['recording', 'cinematic', 'youtube']
  },
  {
    id: 'itemscroller',
    name: 'Item Scroller',
    description: 'Fast inventory management with scrolling, mass crafting, and quick item movement.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/item-scroller',
    thumbnailUrl: 'https://cdn.modrinth.com/data/TlCTRpks/icon.png',
    featured: false,
    popularity: 'medium',
    tags: ['inventory', 'utility', 'crafting']
  },
  {
    id: 'modmenu',
    name: 'Mod Menu',
    description: 'Adds a mod menu to easily view and configure all your installed mods.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/modmenu',
    thumbnailUrl: 'https://cdn.modrinth.com/data/mOgUt4GM/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['utility', 'menu', 'configuration']
  },
  {
    id: 'effortless-building',
    name: 'Effortless Building',
    description: 'Build faster with mirroring, radial symmetry, arrays, and other building utilities.',
    category: 'building',
    minecraftVersions: ['1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/effortless-building',
    thumbnailUrl: 'https://cdn.modrinth.com/data/jhgHTxCh/icon.png',
    previewImages: effortlessBuildingImages,
    featured: false,
    popularity: 'medium',
    tags: ['symmetry', 'building', 'utility']
  },
  {
    id: 'distant-horizons',
    name: 'Distant Horizons',
    description: 'LOD mod that renders terrain far beyond normal view distance. Great for build showcases.',
    category: 'visual',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/distanthorizons',
    thumbnailUrl: 'https://cdn.modrinth.com/data/uCdwusMi/e716cda9bb568b5373ff76e363fb4c6d7278fba6_96.webp',
    previewImages: distantHorizonsImages,
    featured: true,
    popularity: 'high',
    tags: ['lod', 'render-distance', 'visual']
  },
  {
    id: 'create',
    name: 'Create',
    description: 'Build amazing mechanical contraptions with gears, conveyor belts, and automation systems.',
    category: 'building',
    minecraftVersions: ['1.20.1', '1.19.2', '1.18.2'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/create',
    thumbnailUrl: 'https://cdn.modrinth.com/data/LNytGWDc/0732f69d1a97f7c2f296316a91a52a7b981a9c4c_96.webp',
    previewImages: createImages,
    featured: true,
    popularity: 'high',
    tags: ['automation', 'mechanical', 'building']
  },
  {
    id: 'xaeros-minimap',
    name: 'Xaero\'s Minimap',
    description: 'Aesthetic minimap with waypoints, entity radar, and customizable display options.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/xaeros-minimap',
    thumbnailUrl: 'https://cdn.modrinth.com/data/1bokaNcj/icon.png',
    previewImages: xaerosImages,
    featured: false,
    popularity: 'high',
    tags: ['minimap', 'navigation', 'utility']
  },
  {
    id: 'xaeros-world-map',
    name: 'Xaero\'s World Map',
    description: 'Full-screen world map that works seamlessly with Xaero\'s Minimap.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/xaeros-world-map',
    thumbnailUrl: 'https://cdn.modrinth.com/data/NcUtCpym/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['world-map', 'navigation', 'utility']
  },
  {
    id: 'journeymap',
    name: 'JourneyMap',
    description: 'Real-time mapping with web browser display, waypoints, and customizable overlays.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/journeymap',
    thumbnailUrl: 'https://cdn.modrinth.com/data/lfHFW1mp/icon.png',
    previewImages: journeymapImages,
    featured: false,
    popularity: 'high',
    tags: ['map', 'navigation', 'waypoints']
  },
  {
    id: 'rei',
    name: 'Roughly Enough Items (REI)',
    description: 'Browse all items and recipes with search, favorites, and mod integration.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/rei',
    thumbnailUrl: 'https://cdn.modrinth.com/data/nfn13YXA/icon.png',
    previewImages: reiImages,
    featured: false,
    popularity: 'high',
    tags: ['recipes', 'items', 'utility']
  },
  {
    id: 'continuity',
    name: 'Continuity',
    description: 'Connected textures mod for Fabric. Makes glass and other blocks seamless.',
    category: 'visual',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/continuity',
    thumbnailUrl: 'https://cdn.modrinth.com/data/1IjD5062/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['connected-textures', 'visual', 'glass']
  },
  {
    id: 'bobby',
    name: 'Bobby',
    description: 'Caches distant chunks client-side for extended render distance even on servers.',
    category: 'visual',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/bobby',
    thumbnailUrl: 'https://cdn.modrinth.com/data/M08ruV16/icon.png',
    featured: false,
    popularity: 'medium',
    tags: ['render-distance', 'chunks', 'performance']
  },
  {
    id: 'lambdynamiclights',
    name: 'LambDynamicLights',
    description: 'Dynamic lighting for held items like torches. Light up caves as you explore.',
    category: 'visual',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/lambdynamiclights',
    thumbnailUrl: 'https://cdn.modrinth.com/data/yBW8D80W/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['dynamic-lights', 'lighting', 'visual']
  },
  {
    id: 'appleskin',
    name: 'AppleSkin',
    description: 'Food and hunger HUD improvements. See saturation and food value overlays.',
    category: 'utility',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/appleskin',
    thumbnailUrl: 'https://cdn.modrinth.com/data/EsAfCjCV/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['hud', 'food', 'utility']
  },
  {
    id: 'lithium',
    name: 'Lithium',
    description: 'General-purpose optimization mod. Improves game logic performance significantly.',
    category: 'performance',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric'],
    downloadUrl: 'https://modrinth.com/mod/lithium',
    thumbnailUrl: 'https://cdn.modrinth.com/data/gvQqBUqZ/icon.png',
    featured: true,
    popularity: 'high',
    tags: ['optimization', 'performance', 'server']
  },
  {
    id: 'starlight',
    name: 'Starlight',
    description: 'Rewrites the light engine for massive performance improvements in lighting.',
    category: 'performance',
    minecraftVersions: ['1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/starlight',
    thumbnailUrl: 'https://cdn.modrinth.com/data/H8CaAYZC/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['lighting', 'optimization', 'performance']
  },
  {
    id: 'entityculling',
    name: 'Entity Culling',
    description: 'Skips rendering entities that aren\'t visible. Great FPS boost in busy areas.',
    category: 'performance',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/entityculling',
    thumbnailUrl: 'https://cdn.modrinth.com/data/NNAgCjsB/icon.png',
    featured: false,
    popularity: 'high',
    tags: ['culling', 'fps', 'performance']
  }
];

export const minecraftShaders: MinecraftShader[] = [
  {
    id: 'complementary-reimagined',
    name: 'Complementary Reimagined',
    description: 'Stunning visuals with excellent performance. Perfect balance for builders who want beauty without lag.',
    previewImageUrl: complementaryHero,
    previewImages: complementaryImages,
    comparisonImage: complementaryComparison,
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://modrinth.com/shader/complementary-reimagined',
    featured: true,
    features: ['PBR support', 'Volumetric lighting', 'Color grading', 'Ambient occlusion']
  },
  {
    id: 'bsl',
    name: 'BSL Shaders',
    description: 'Beautiful, customizable shaders with vibrant colors and smooth lighting transitions.',
    previewImageUrl: bslHero,
    previewImages: bslImages,
    comparisonImage: bslComparison,
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://modrinth.com/shader/bsl-shaders',
    featured: true,
    features: ['Customizable colors', 'Bloom effects', 'Water reflections', 'Motion blur']
  },
  {
    id: 'seus-renewed',
    name: 'SEUS Renewed',
    description: 'Classic shader pack with stunning ray-traced-like effects. Industry standard for cinematic shots.',
    previewImageUrl: 'https://sonicether.com/imgs/seus/renewed/1.png',
    performanceLevel: 'high',
    recommendedGpuTier: 'high-end',
    downloadUrl: 'https://www.sonicether.com/seus/',
    featured: true,
    features: ['Global illumination', 'Realistic water', 'Dynamic shadows', 'Lens effects']
  },
  {
    id: 'sildurs-vibrant',
    name: 'Sildur\'s Vibrant',
    description: 'Multiple presets from lite to extreme. Great for any hardware with scaling options.',
    previewImageUrl: 'https://sildurs-shaders.github.io/images/vibrant/1.jpg',
    performanceLevel: 'medium',
    recommendedGpuTier: 'entry',
    downloadUrl: 'https://sildurs-shaders.github.io/',
    featured: false,
    features: ['Multiple presets', 'Volumetric clouds', 'Depth of field', 'Good performance']
  },
  {
    id: 'nostalgia',
    name: 'Nostalgia Shader',
    description: 'Enhances vanilla Minecraft aesthetics without going overboard. Clean and subtle.',
    previewImageUrl: nostalgiaHero,
    previewImages: nostalgiaImages,
    comparisonImage: nostalgiaComparison,
    performanceLevel: 'low',
    recommendedGpuTier: 'integrated',
    downloadUrl: 'https://modrinth.com/shader/nostalgia-shader',
    featured: false,
    features: ['Vanilla-enhanced', 'Lightweight', 'Soft shadows', 'Natural colors']
  },
  {
    id: 'kappa',
    name: 'Kappa Shader',
    description: 'Photorealistic lighting with emphasis on natural sky and atmosphere. Great for landscapes.',
    previewImageUrl: kappaHero,
    previewImages: kappaImages,
    comparisonImage: kappaComparison,
    performanceLevel: 'high',
    recommendedGpuTier: 'high-end',
    downloadUrl: 'https://modrinth.com/shader/kappa-shader',
    featured: true,
    features: ['Realistic sky', 'Atmospheric scattering', 'Cloud shadows', 'PBR materials']
  },
  {
    id: 'chocapic13',
    name: 'Chocapic13\'s Shaders',
    description: 'Long-running shader with tons of customization. Various lite to extreme versions.',
    previewImageUrl: 'https://www.chocapic13.org/images/shader/main.jpg',
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://www.chocapic13.org/',
    featured: false,
    features: ['Highly customizable', 'Good water', 'Lens flares', 'DOF']
  },
  {
    id: 'super-duper-vanilla',
    name: 'Super Duper Vanilla',
    description: 'The shader Minecraft deserved. Enhances vanilla look with subtle improvements.',
    previewImageUrl: sdvHero,
    previewImages: sdvImages,
    comparisonImage: sdvComparison,
    performanceLevel: 'low',
    recommendedGpuTier: 'integrated',
    downloadUrl: 'https://modrinth.com/shader/super-duper-vanilla',
    featured: false,
    features: ['Vanilla-style', 'Very lightweight', 'Subtle shadows', 'Warm lighting']
  },
  {
    id: 'rethinking-voxels',
    name: 'Rethinking Voxels',
    description: 'Path-traced global illumination and reflections. Cutting-edge realistic lighting.',
    previewImageUrl: rethinkingVoxelsInterior,
    previewImages: rethinkingVoxelsImages,
    performanceLevel: 'high',
    recommendedGpuTier: 'high-end',
    downloadUrl: 'https://modrinth.com/shader/rethinking-voxels',
    featured: true,
    features: ['Path tracing', 'Global illumination', 'Realistic reflections', 'Advanced lighting']
  },
  {
    id: 'photon',
    name: 'Photon Shader',
    description: 'Cinematic shader with ray-traced lighting effects. Beautiful for screenshots.',
    previewImageUrl: 'https://cdn.modrinth.com/data/1a8MHpTZ/images/d93d31dfb2e429ae94cd26b0f1ca6db59eb684c4.png',
    performanceLevel: 'high',
    recommendedGpuTier: 'high-end',
    downloadUrl: 'https://modrinth.com/shader/photon-shader',
    featured: false,
    features: ['Ray tracing', 'Cinematic', 'Volumetrics', 'Beautiful sunsets']
  },
  {
    id: 'bliss',
    name: 'Bliss Shaders',
    description: 'Stylized shaders with beautiful colors and unique artistic vision.',
    previewImageUrl: 'https://cdn.modrinth.com/data/ZLrfpQvm/images/7be33d4b2a88eb55bca24f428a8fd2b53f5b46ea.png',
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://modrinth.com/shader/bliss-shader',
    featured: false,
    features: ['Stylized', 'Beautiful colors', 'Unique look', 'Good performance']
  },
  {
    id: 'makeup-ultra-fast',
    name: 'MakeUp - Ultra Fast',
    description: 'Extremely lightweight shader that runs on almost any hardware.',
    previewImageUrl: 'https://cdn.modrinth.com/data/izsIPI5p/images/ec3aa5eb3bdd31fb8ee22b8ef29a26ad3f62a7bc.png',
    performanceLevel: 'low',
    recommendedGpuTier: 'integrated',
    downloadUrl: 'https://modrinth.com/shader/makeup-ultra-fast-shaders',
    featured: false,
    features: ['Ultra fast', 'Low-end friendly', 'Basic shadows', 'Minimal overhead']
  },
  {
    id: 'tea',
    name: 'Tea Shaders',
    description: 'Vibrant and colorful shader pack with beautiful skies and water effects.',
    previewImageUrl: 'https://cdn.modrinth.com/data/MrZSWDhn/images/3c7b03bf2c9f75c23ab396fa8f2bab93adff2e95.png',
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://modrinth.com/shader/tea-shaders',
    featured: false,
    features: ['Vibrant colors', 'Beautiful sky', 'Water effects', 'Good balance']
  },
  {
    id: 'astralex',
    name: 'AstraLex Shaders',
    description: 'Performant shader with focus on quality visuals without heavy GPU load.',
    previewImageUrl: 'https://cdn.modrinth.com/data/nSexFc5n/images/bf8bbee0dc28e438c2e96f4bc92c419e4ccb1b12.png',
    performanceLevel: 'medium',
    recommendedGpuTier: 'entry',
    downloadUrl: 'https://modrinth.com/shader/astralex-shader',
    featured: false,
    features: ['Performant', 'Quality visuals', 'Good shadows', 'Balanced']
  },
  {
    id: 'oceano',
    name: 'Oceano Shaders',
    description: 'Specialized in stunning water and ocean effects. Perfect for ocean builds.',
    previewImageUrl: 'https://cdn.modrinth.com/data/76kubKJu/images/2d7d4c20a3d8b45abd1d6b45ec4a63e9b7f7ef0c.png',
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://modrinth.com/shader/oceano-shaders',
    featured: false,
    features: ['Amazing water', 'Ocean focused', 'Waves', 'Underwater effects']
  },
  {
    id: 'projectluma',
    name: 'projectLUMA',
    description: 'Spiritual successor to KUDA. Clean, natural lighting with good performance.',
    previewImageUrl: 'https://cdn.modrinth.com/data/FnS1LW4n/images/d0dfe1b2a5e7a58c52e21d6f2e6e79e45ac27e7c.png',
    performanceLevel: 'medium',
    recommendedGpuTier: 'mid-range',
    downloadUrl: 'https://modrinth.com/shader/projectluma',
    featured: false,
    features: ['Natural lighting', 'KUDA successor', 'Clean look', 'Balanced']
  },
  {
    id: 'miniature',
    name: 'Miniature Shader',
    description: 'Extremely lightweight with shadows and subtle enhancements. Runs on anything.',
    previewImageUrl: 'https://cdn.modrinth.com/data/fZ8btDdJ/images/44cbef6a8db9e3d82fae72c92b7f5c19dc1ac79e.png',
    performanceLevel: 'low',
    recommendedGpuTier: 'integrated',
    downloadUrl: 'https://modrinth.com/shader/miniature-shader',
    featured: false,
    features: ['Extremely light', 'Basic shadows', 'Subtle effects', 'Runs anywhere']
  }
];

export const editorPicks: EditorPick[] = [
  {
    id: 'pick-1',
    resourceId: 'litematica',
    resourceType: 'mod',
    category: 'builders',
    reason: 'Essential for recreating complex builds with precision'
  },
  {
    id: 'pick-2',
    resourceId: 'axiom',
    resourceType: 'mod',
    category: 'builders',
    reason: 'Professional-grade terrain and sculpting tools'
  },
  {
    id: 'pick-3',
    resourceId: 'complementary-reimagined',
    resourceType: 'shader',
    category: 'content-creators',
    reason: 'Best balance of beauty and performance for recordings'
  },
  {
    id: 'pick-4',
    resourceId: 'replaymod',
    resourceType: 'mod',
    category: 'content-creators',
    reason: 'Industry standard for Minecraft cinematics'
  },
  {
    id: 'pick-5',
    resourceId: 'sodium',
    resourceType: 'mod',
    category: 'hardcore',
    reason: 'Massive FPS boost for intensive survival sessions'
  },
  {
    id: 'pick-6',
    resourceId: 'distant-horizons',
    resourceType: 'mod',
    category: 'builders',
    reason: 'See your mega builds from incredible distances'
  },
  {
    id: 'pick-7',
    resourceId: 'seus-renewed',
    resourceType: 'shader',
    category: 'content-creators',
    reason: 'Stunning visuals for high-quality screenshots and videos'
  },
  {
    id: 'pick-8',
    resourceId: 'minihud',
    resourceType: 'mod',
    category: 'hardcore',
    reason: 'Essential info overlay for technical players'
  }
];

export const minecraftModpacks: MinecraftModpack[] = [
  {
    id: 'builders-essentials',
    name: 'Builder\'s Essentials',
    description: 'Everything you need for creative building: Litematica, WorldEdit, Axiom, and more building tools in one pack.',
    downloadUrl: 'https://modrinth.com/modpack/builders-essentials',
    modCount: 15,
    includedMods: ['litematica', 'worldedit', 'axiom', 'minihud', 'tweakeroo', 'itemscroller', 'effortless-building', 'sodium', 'iris', 'distant-horizons'],
    minecraftVersions: ['1.21.1', '1.20.4', '1.20.1'],
    modLoader: 'fabric',
    featured: true,
    category: 'building',
    tags: ['building', 'creative', 'schematic', 'professional']
  },
  {
    id: 'fabulously-optimized',
    name: 'Fabulously Optimized',
    description: 'Maximum performance with all essential optimization mods. Sodium, Lithium, and more for smooth gameplay.',
    downloadUrl: 'https://modrinth.com/modpack/fabulously-optimized',
    modCount: 30,
    includedMods: ['sodium', 'lithium', 'starlight', 'entityculling', 'modmenu', 'lambdynamiclights', 'continuity'],
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1'],
    modLoader: 'fabric',
    featured: true,
    category: 'performance',
    tags: ['optimization', 'fps', 'performance', 'lightweight']
  },
  {
    id: 'simply-shaders',
    name: 'Simply Shaders',
    description: 'Pre-configured shader setup with Iris, Sodium, and essential visual mods for stunning graphics.',
    downloadUrl: 'https://modrinth.com/modpack/simply-shaders',
    modCount: 12,
    includedMods: ['sodium', 'iris', 'distant-horizons', 'lambdynamiclights', 'continuity', 'bobby'],
    minecraftVersions: ['1.21.1', '1.20.4', '1.20.1'],
    modLoader: 'fabric',
    featured: true,
    category: 'visual',
    tags: ['shaders', 'graphics', 'visual', 'beautiful']
  },
  {
    id: 'craftech-builders-pack',
    name: 'CrafTech Builder\'s Pack',
    description: 'Our recommended modpack for following along with CrafTech tutorials. Includes all essential building mods.',
    downloadUrl: '#',
    modCount: 20,
    includedMods: ['litematica', 'worldedit', 'axiom', 'sodium', 'iris', 'minihud', 'tweakeroo', 'itemscroller', 'replaymod', 'distant-horizons', 'continuity', 'modmenu'],
    minecraftVersions: ['1.21.1', '1.20.4', '1.20.1'],
    modLoader: 'fabric',
    featured: true,
    category: 'all-in-one',
    tags: ['craftech', 'tutorial', 'complete', 'recommended']
  },
  {
    id: 'content-creator-kit',
    name: 'Content Creator Kit',
    description: 'Perfect for YouTubers and streamers: Replay Mod, shaders support, and recording-friendly optimizations.',
    downloadUrl: 'https://modrinth.com/modpack/content-creator-kit',
    modCount: 18,
    includedMods: ['replaymod', 'sodium', 'iris', 'distant-horizons', 'bobby', 'continuity', 'lambdynamiclights'],
    minecraftVersions: ['1.21.1', '1.20.4', '1.20.1'],
    modLoader: 'fabric',
    featured: false,
    category: 'visual',
    tags: ['youtube', 'streaming', 'recording', 'cinematic']
  },
  {
    id: 'redstone-toolkit',
    name: 'Redstone Toolkit',
    description: 'Essential mods for redstone engineers: MiniHUD overlays, carpet features, and technical tools.',
    downloadUrl: 'https://modrinth.com/modpack/redstone-toolkit',
    modCount: 10,
    includedMods: ['litematica', 'minihud', 'tweakeroo', 'itemscroller', 'sodium'],
    minecraftVersions: ['1.21.1', '1.20.4', '1.20.1'],
    modLoader: 'fabric',
    featured: false,
    category: 'building',
    tags: ['redstone', 'technical', 'engineering', 'contraptions']
  }
];

export const availableMinecraftVersions = [
  '1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'
];

export const modCategories = [
  { id: 'all', label: 'All' },
  { id: 'building', label: 'Building' },
  { id: 'utility', label: 'Utility' },
  { id: 'performance', label: 'Performance' },
  { id: 'visual', label: 'Visual' }
] as const;
