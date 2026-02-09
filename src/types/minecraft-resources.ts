// Type definitions for Minecraft Resources Hub

export interface ResourcePreviewImage {
  url: string;
  alt: string;
  caption?: string;
}

export interface MinecraftMod {
  id: string;
  name: string;
  description: string;
  category: 'building' | 'utility' | 'performance' | 'visual';
  minecraftVersions: string[];
  modLoaders: ('fabric' | 'forge')[];
  downloadUrl: string;
  thumbnailUrl?: string;
  previewImages?: ResourcePreviewImage[];
  featured?: boolean;
  popularity: 'high' | 'medium' | 'low';
  tags: string[];
}

export interface ShaderComparisonImage {
  before: string;
  after: string;
  beforeAlt: string;
  afterAlt: string;
  caption?: string;
}

export interface AnimatedComparison {
  /** GIF or video URL showing shader effects in motion */
  url: string;
  alt: string;
  caption?: string;
  /** Duration of the animation in seconds (for display purposes) */
  duration?: number;
  /** Type of effect shown: day-night cycle, weather, lighting, etc. */
  effectType?: 'day-night' | 'weather' | 'lighting' | 'water' | 'other';
}

export interface MinecraftShader {
  id: string;
  name: string;
  description: string;
  previewImageUrl: string;
  previewImages?: ResourcePreviewImage[];
  comparisonImage?: ShaderComparisonImage;
  animatedComparison?: AnimatedComparison;
  performanceLevel: 'low' | 'medium' | 'high';
  recommendedGpuTier: 'integrated' | 'entry' | 'mid-range' | 'high-end';
  downloadUrl: string;
  featured?: boolean;
  features: string[];
}

export interface EditorPick {
  id: string;
  resourceId: string;
  resourceType: 'mod' | 'shader';
  category: 'builders' | 'hardcore' | 'content-creators';
  reason: string;
}

export interface MinecraftModpack {
  id: string;
  name: string;
  description: string;
  thumbnailUrl?: string;
  downloadUrl: string;
  modCount: number;
  includedMods: string[]; // mod IDs from minecraftMods
  minecraftVersions: string[];
  modLoader: 'fabric' | 'forge';
  featured?: boolean;
  category: 'building' | 'performance' | 'visual' | 'all-in-one';
  tags: string[];
}

export type ResourceCategory = 'all' | 'mods' | 'shaders' | 'modpacks';
export type PerformanceFilter = 'all' | 'low' | 'medium' | 'high';
export type MinecraftVersionFilter = string | 'all';
