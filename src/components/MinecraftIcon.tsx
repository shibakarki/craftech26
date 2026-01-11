import { useState } from 'react';

interface MinecraftIconProps {
  blockId: string;
  size?: number;
  className?: string;
}

// Asset base URL from the official Minecraft assets repository (1.21.11)
const ASSET_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.11/assets/minecraft/textures';

// Clean the block ID to get just the item/block name
const getCleanId = (blockId: string): string => {
  return blockId.replace('minecraft:', '').split('[')[0].toLowerCase();
};

// Get the texture URL - try item first, then block
const getTextureUrl = (cleanId: string, type: 'item' | 'block'): string => {
  return `${ASSET_BASE}/${type}/${cleanId}.png`;
};

const MinecraftIcon = ({ blockId, size = 32, className = '' }: MinecraftIconProps) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [tried, setTried] = useState<'none' | 'item' | 'block'>('none');
  
  const cleanId = getCleanId(blockId);

  // Try loading item texture first, then block texture
  const handleError = () => {
    if (tried === 'none') {
      // First try failed (item), try block
      setTried('item');
      setImageSrc(getTextureUrl(cleanId, 'block'));
    } else if (tried === 'item') {
      // Block also failed, show fallback
      setTried('block');
      setError(true);
    }
  };

  const handleLoad = () => {
    // Image loaded successfully
  };

  // Initialize image source on first render
  if (imageSrc === null && tried === 'none') {
    setImageSrc(getTextureUrl(cleanId, 'item'));
  }

  // Show fallback for errors or technical blocks
  if (error || cleanId === 'air' || cleanId === 'void_air' || cleanId === 'cave_air') {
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
      src={imageSrc || ''}
      alt={cleanId}
      width={size}
      height={size}
      className={`${className}`}
      style={{ 
        imageRendering: 'pixelated',
        width: size,
        height: size,
      }}
      onError={handleError}
      onLoad={handleLoad}
    />
  );
};

export default MinecraftIcon;
