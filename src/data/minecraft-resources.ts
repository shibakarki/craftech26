import { MinecraftMod, MinecraftShader, EditorPick } from '@/types/minecraft-resources';

export const minecraftMods: MinecraftMod[] = [
  {
    id: 'litematica',
    name: 'Litematica',
    description: 'The ultimate schematic mod for building. Create, save, and load schematics with holographic overlays.',
    category: 'building',
    minecraftVersions: ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4'],
    modLoaders: ['fabric', 'forge'],
    downloadUrl: 'https://modrinth.com/mod/litematica',
    thumbnailUrl: 'https://cdn.modrinth.com/data/ccKDOlHs/icon.png',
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
    thumbnailUrl: 'https://cdn.modrinth.com/data/T6auz5G6/icon.png',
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
    thumbnailUrl: 'https://cdn.modrinth.com/data/AANobbMI/icon.png',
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
    thumbnailUrl: 'https://cdn.modrinth.com/data/YL57xq9U/icon.png',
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
    thumbnailUrl: 'https://cdn.modrinth.com/data/uCdwusMi/icon.png',
    featured: true,
    popularity: 'high',
    tags: ['lod', 'render-distance', 'visual']
  }
];

export const minecraftShaders: MinecraftShader[] = [
  {
    id: 'complementary-reimagined',
    name: 'Complementary Reimagined',
    description: 'Stunning visuals with excellent performance. Perfect balance for builders who want beauty without lag.',
    previewImageUrl: 'https://cdn.modrinth.com/data/HVnmMxH1/images/fba7ce9e60a0c0d3c7af52bd0d6d7ad0a1c6c3e2.png',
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
    previewImageUrl: 'https://cdn.modrinth.com/data/Q1vvjJYV/images/5c7f3b9e8d5a1c2b3d4e5f6a7b8c9d0e1f2a3b4c.png',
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
    previewImageUrl: 'https://cdn.modrinth.com/data/nostalgia/images/main.png',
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
    previewImageUrl: 'https://rre36.com/media/kappa/kappa_1.jpg',
    performanceLevel: 'high',
    recommendedGpuTier: 'high-end',
    downloadUrl: 'https://rre36.com/kappa',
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
    previewImageUrl: 'https://cdn.modrinth.com/data/sdv/images/main.png',
    performanceLevel: 'low',
    recommendedGpuTier: 'integrated',
    downloadUrl: 'https://modrinth.com/shader/super-duper-vanilla',
    featured: false,
    features: ['Vanilla-style', 'Very lightweight', 'Subtle shadows', 'Warm lighting']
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
