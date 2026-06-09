import { CSSProperties } from "react";
import { mcBlockTexture } from "@/lib/mcAssets";

export interface IsometricCssBlockProps {
  /** Block id (e.g. "grass_block") used for all 3 faces, or per-face overrides. */
  block: string;
  top?: string;
  left?: string;
  right?: string;
  /** Outer size in px. */
  size?: number;
  className?: string;
}

/**
 * Lightweight CSS 3D isometric block (top + left + right faces) with
 * Minecraft-style face shading. No WebGL.
 */
export function IsometricCssBlock({
  block,
  top,
  left,
  right,
  size = 48,
  className,
}: IsometricCssBlockProps) {
  const t = mcBlockTexture(top ?? `${block}_top`);
  const tFallback = mcBlockTexture(block);
  const l = mcBlockTexture(left ?? `${block}_side`);
  const r = mcBlockTexture(right ?? `${block}_side`);

  // The 3 visible faces of an iso cube — width = size, height = size/2 (half-height
 // diamond projection for the top, and rhombi for sides).
  const face: CSSProperties = {
    position: "absolute",
    width: size,
    height: size,
    imageRendering: "pixelated",
    backgroundSize: "100% 100%",
    backgroundRepeat: "no-repeat",
  };

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        perspective: size * 8,
        display: "inline-block",
      }}
      aria-label={block}
    >
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          transformStyle: "preserve-3d",
          transform: "rotateX(30deg) rotateY(-45deg)",
        }}
      >
        {/* TOP */}
        <div
          style={{
            ...face,
            backgroundImage: `url(${t}), url(${tFallback})`,
            transform: `translateZ(${size / 2}px)`,
            filter: "brightness(1)",
          }}
        />
        {/* LEFT (faces -X) */}
        <div
          style={{
            ...face,
            backgroundImage: `url(${l})`,
            transform: `rotateY(-90deg) translateZ(${size / 2}px)`,
            filter: "brightness(0.85)",
          }}
        />
        {/* RIGHT (faces +Z, rendered as front for iso view) */}
        <div
          style={{
            ...face,
            backgroundImage: `url(${r})`,
            transform: `translateZ(${size / 2}px)`,
            filter: "brightness(0.65)",
          }}
        />
      </div>
    </div>
  );
}

export default IsometricCssBlock;