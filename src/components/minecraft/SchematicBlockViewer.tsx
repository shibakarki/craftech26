import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { mcBlockTexture } from "@/lib/mcAssets";

export type SlabState = "bottom" | "top" | "double";

export interface SchematicBlockViewerProps {
  /** "slab" or "water" demo. Extend as needed. */
  mode: "slab" | "water";
  /** Texture name for slab faces (e.g. "stone"). */
  slabTexture?: string;
  /** Initial slab state. */
  slabState?: SlabState;
  /** Initial water level (1..8). */
  waterLevel?: number;
  /** Pixel height of canvas. */
  height?: number;
  className?: string;
}

/* ---------- pixel-art texture loader ---------- */
function usePixelTexture(url: string): THREE.Texture {
  const tex = useLoader(THREE.TextureLoader, url) as THREE.Texture;
  useEffect(() => {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
  }, [tex]);
  return tex;
}

/* ---------- Slab ---------- */
function SlabMesh({ texture, state }: { texture: string; state: SlabState }) {
  const map = usePixelTexture(mcBlockTexture(texture));
  const { height, y } = useMemo(() => {
    if (state === "double") return { height: 1, y: 0 };
    if (state === "top") return { height: 0.5, y: 0.25 };
    return { height: 0.5, y: -0.25 }; // bottom
  }, [state]);

  return (
    <mesh position={[0, y, 0]}>
      <boxGeometry args={[1, height, 1]} />
      <meshStandardMaterial map={map} />
    </mesh>
  );
}

/* ---------- Water ---------- */
function WaterMesh({ level }: { level: number }) {
  const tex = usePixelTexture(mcBlockTexture("water_still"));
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  // animate texture offset to simulate flow
  useFrame(() => {
    tex.offset.y -= 0.003;
  });

  const h = THREE.MathUtils.clamp(level, 1, 8) / 8;
  return (
    <mesh position={[0, -0.5 + h / 2, 0]}>
      <boxGeometry args={[1, h, 1]} />
      <meshStandardMaterial
        ref={matRef}
        map={tex}
        transparent
        opacity={0.65}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ---------- Viewer ---------- */
export function SchematicBlockViewer({
  mode,
  slabTexture = "stone",
  slabState: initialSlab = "bottom",
  waterLevel: initialLevel = 8,
  height = 360,
  className,
}: SchematicBlockViewerProps) {
  const [slabState, setSlabState] = useState<SlabState>(initialSlab);
  const [level, setLevel] = useState<number>(initialLevel);

  return (
    <div className={className} style={{ width: "100%" }}>
      <div
        style={{
          width: "100%",
          height,
          borderRadius: 12,
          overflow: "hidden",
          background: "#0f1115",
        }}
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [2.2, 1.8, 2.2], fov: 45 }}
          gl={{ antialias: true }}
        >
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 5, 2]} intensity={0.9} />
          <Suspense fallback={null}>
            {mode === "slab" ? (
              <SlabMesh texture={slabTexture} state={slabState} />
            ) : (
              <WaterMesh level={level} />
            )}
          </Suspense>
          <gridHelper args={[6, 6, "#444", "#222"]} position={[0, -0.501, 0]} />
          <OrbitControls enableDamping />
        </Canvas>
      </div>

      {mode === "slab" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Slab state:</span>
          {(["bottom", "top", "double"] as SlabState[]).map((s) => (
            <button
              key={s}
              onClick={() => setSlabState(s)}
              className={`rounded-full border px-3 py-1 text-xs capitalize transition ${
                slabState === s
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background hover:bg-muted"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {mode === "water" && (
        <div className="mt-3 flex items-center gap-3">
          <label className="text-sm font-medium">Water level: {level}</label>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={level}
            onChange={(e) => setLevel(parseInt(e.target.value, 10))}
            className="flex-1"
          />
        </div>
      )}
    </div>
  );
}

export default SchematicBlockViewer;