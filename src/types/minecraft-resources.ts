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

export interface MinecraftShader {
  id: string;
  name: string;
  description: string;
  previewImageUrl: string;
  previewImages?: ResourcePreviewImage[];
  comparisonImage?: ShaderComparisonImage;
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

export type ResourceCategory = 'all' | 'mods' | 'shaders' | 'tools';
export type PerformanceFilter = 'all' | 'low' | 'medium' | 'high';
export type MinecraftVersionFilter = string | 'all';
