import { Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState, forwardRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import type { VoxelGrid } from "@/lib/schematic/parser";
import { isTransparentBlock } from "@/lib/schematic/textures";
import { resolveBlockModel } from "@/lib/schematic/mcModel";
import { bakeModel, buildElementGeometry, buildElementMaterials, type BakedElement } from "@/lib/schematic/modelMesh";

export interface RenderSettings {
  ambient: number;
  sun: number;
  wireframe: boolean;
  shadows: boolean;
  grid: boolean;
  textures: boolean;
}

export interface SchematicViewer3DHandle {
  exportPNG: (filename?: string) => void;
  /** Render the current frame and return it as a PNG blob (used for thumbnails). */
  capturePNGBlob: () => Promise<Blob | null>;
}

interface Props {
  grid: VoxelGrid;
  settings?: RenderSettings;
  /** Inclusive Y-layer range to render. Defaults to the whole build. */
  layerRange?: [number, number];
  /** Slowly spin the camera around the build (used by the homepage hero). */
  autoRotate?: boolean;
  /** Allow mouse/touch camera control. Defaults to true. */
  interactive?: boolean;
  /** Hide the block-count badge overlay. */
  hideBadge?: boolean;
  /** Canvas clear colour. Defaults to the viewer's dark slate. */
  background?: string | null;
  /** Called once every block model + texture has finished loading (or failed). */
  onLoaded?: () => void;
}

const DEFAULT_SETTINGS: RenderSettings = {
  ambient: 0.7, sun: 0.9, wireframe: false, shadows: false, grid: true, textures: true,
};

interface BlockGroup {
  paletteIndex: number;
  blockId: string;
  positions: Float32Array;
  fullCubeFallback: boolean;
}

function bareId(id: string): string {
  return id.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
}

function colorForBlock(blockId: string): THREE.Color {
  const id = bareId(blockId);
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  const c = new THREE.Color();
  c.setHSL(((h >>> 0) % 360) / 360, 0.45, 0.55);
  return c;
}

/**
 * Build per-block instance positions. We do not fully cull (since we don't
 * know if a neighbour is a full cube without async resolve), but we do cull
 * shared faces between identical full-cube blocks (which is the common big
 * win for mass-volume builds).
 */
function buildInstanceGroups(
  grid: VoxelGrid,
  fullCubeMap: Map<number, boolean>,
  layerRange?: [number, number],
): BlockGroup[] {
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;
  const yMin = Math.max(0, layerRange ? layerRange[0] : 0);
  const yMax = Math.min(sizeY - 1, layerRange ? layerRange[1] : sizeY - 1);
  const transparent = palette.map((b) => isTransparentBlock(b));
  const at = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ) return -1;
    return cells[y * sizeX * sizeZ + z * sizeX + x];
  };
  const isFullSolid = (idx: number) =>
    idx >= 0 && (fullCubeMap.get(idx) ?? false) && !transparent[idx];

  const buckets = new Map<number, number[]>();
  for (let y = yMin; y <= yMax; y++) {
    for (let z = 0; z < sizeZ; z++) {
      for (let x = 0; x < sizeX; x++) {
        const pi = cells[y * sizeX * sizeZ + z * sizeX + x];
        if (pi < 0) continue;
        if (fullCubeMap.get(pi) && !transparent[pi] && y > yMin && y < yMax) {
          if (
            isFullSolid(at(x + 1, y, z)) && isFullSolid(at(x - 1, y, z)) &&
            isFullSolid(at(x, y + 1, z)) && isFullSolid(at(x, y - 1, z)) &&
            isFullSolid(at(x, y, z + 1)) && isFullSolid(at(x, y, z - 1))
          ) continue;
        }
        let arr = buckets.get(pi);
        if (!arr) { arr = []; buckets.set(pi, arr); }
        arr.push(x, y, z);
      }
    }
  }
  const groups: BlockGroup[] = [];
  for (const [pi, arr] of buckets) {
    groups.push({
      paletteIndex: pi,
      blockId: palette[pi] || "minecraft:stone",
      positions: new Float32Array(arr),
      fullCubeFallback: !!fullCubeMap.get(pi),
    });
  }
  return groups;
}

/** Renders one InstancedMesh per (blockId, element). Awaits model resolution. */
function ModelInstancedBlocks({
  blockId, positions, wireframe, textures, onDone,
}: { blockId: string; positions: Float32Array; wireframe: boolean; textures: boolean; onDone?: () => void }) {
  const [baked, setBaked] = useState<BakedElement[] | null>(null);
  const [materialsList, setMaterialsList] = useState<THREE.Material[][] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const model = await resolveBlockModel(blockId);
      if (cancel) return;
      if (model.fallback || !model.elements.length) { setFailed(true); onDone?.(); return; }
      const baked = bakeModel(model);
      const matsByElement = await Promise.all(baked.map((b) => buildElementMaterials(blockId, b)));
      if (cancel) return;
      setBaked(baked);
      setMaterialsList(matsByElement);
      onDone?.();
    })().catch(() => { if (!cancel) { setFailed(true); onDone?.(); } });
    return () => { cancel = true; };
  }, [blockId]);

  // Effective materials respecting wireframe / textures-off toggles.
  const effective = useMemo(() => {
    if (!materialsList) return null;
    if (!wireframe && textures) return materialsList;
    const fallbackColor = colorForBlock(blockId);
    return materialsList.map((mats) => mats.map((m) => {
      const lm = m as THREE.MeshLambertMaterial;
      const c = lm.clone();
      c.wireframe = wireframe;
      if (!textures) {
        c.map = null;
        c.color = fallbackColor;
        c.needsUpdate = true;
      }
      return c;
    }));
  }, [materialsList, wireframe, textures, blockId]);

  useEffect(() => () => {
    if (effective) effective.forEach((set) => set.forEach((m) => m.dispose()));
  }, [effective]);

  if (failed || !baked || !effective) {
    return <FallbackInstancedCube blockId={blockId} positions={positions} wireframe={wireframe} />;
  }

  return (
    <group>
      {baked.map((b, i) => (
        <BakedElementMesh key={i} baked={b} materials={effective[i]} positions={positions} />
      ))}
    </group>
  );
}

function BakedElementMesh({
  baked, materials, positions,
}: { baked: BakedElement; materials: THREE.Material[]; positions: Float32Array }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => buildElementGeometry(baked), [baked]);
  const count = positions.length / 3;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    // Geometry is baked in cell space (position + rotations included), so
    // instances translate directly to the block's grid origin.
    for (let i = 0; i < count; i++) {
      dummy.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [baked, positions, count]);

  useEffect(() => () => { geometry.dispose(); }, [geometry]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, materials as unknown as THREE.Material, count]}
      castShadow
      receiveShadow
    />
  );
}

function FallbackInstancedCube({
  blockId, positions, wireframe,
}: { blockId: string; positions: Float32Array; wireframe: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = positions.length / 3;
  const material = useMemo(() => new THREE.MeshLambertMaterial({
    color: colorForBlock(blockId), wireframe,
  }), [blockId, wireframe]);
  useEffect(() => () => { material.dispose(); }, [material]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.set(positions[i * 3] + 0.5, positions[i * 3 + 1] + 0.5, positions[i * 3 + 2] + 0.5);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions, count]);

  return (
    <instancedMesh ref={meshRef} args={[undefined as unknown as THREE.BufferGeometry, material, count]}>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}

function VoxelMeshes({ grid, wireframe, textures, layerRange, onLoaded }: { grid: VoxelGrid; wireframe: boolean; textures: boolean; layerRange?: [number, number]; onLoaded?: () => void }) {
  const [cubeMapReady, setCubeMapReady] = useState(false);
  const doneRef = useRef<Set<number>>(new Set());
  const firedRef = useRef(false);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;
  // First pass: build groups using a "best guess" full-cube map. We start
  // empty (no culling) to be safe — culling refines as models resolve.
  const [fullCubeMap, setFullCubeMap] = useState<Map<number, boolean>>(new Map());

  useEffect(() => {
    let cancel = false;
    (async () => {
      const m = new Map<number, boolean>();
      const promises = grid.palette.map(async (id, i) => {
        const model = await resolveBlockModel(id);
        if (model.fallback || model.elements.length !== 1) return;
        const e = model.elements[0];
        if (e.from[0] === 0 && e.from[1] === 0 && e.from[2] === 0 &&
            e.to[0] === 16 && e.to[1] === 16 && e.to[2] === 16) {
          m.set(i, true);
        }
      });
      await Promise.all(promises);
      if (!cancel) { setFullCubeMap(m); setCubeMapReady(true); }
    })();
    return () => { cancel = true; };
  }, [grid]);

  useEffect(() => { doneRef.current = new Set(); firedRef.current = false; setCubeMapReady(false); }, [grid]);

  const groups = useMemo(
    () => buildInstanceGroups(grid, fullCubeMap, layerRange),
    [grid, fullCubeMap, layerRange]
  );

  const check = () => {
    if (firedRef.current || !cubeMapReady) return;
    if (groups.every((g) => doneRef.current.has(g.paletteIndex))) {
      firedRef.current = true;
      // Give the renderer a couple of frames to draw the final textures.
      requestAnimationFrame(() => requestAnimationFrame(() => onLoadedRef.current?.()));
    }
  };
  useEffect(check); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <group>
      {groups.map((g) => (
        <ModelInstancedBlocks
          key={g.paletteIndex}
          blockId={g.blockId}
          positions={g.positions}
          wireframe={wireframe}
          textures={textures}
          onDone={() => { doneRef.current.add(g.paletteIndex); check(); }}
        />
      ))}
    </group>
  );
}

function CenterCamera({ grid }: { grid: VoxelGrid }) {
  const { camera } = useThree();
  useEffect(() => {
    const cx = grid.sizeX / 2;
    const cy = grid.sizeY / 2;
    const cz = grid.sizeZ / 2;
    const radius = Math.max(grid.sizeX, grid.sizeY, grid.sizeZ);
    const dist = radius * 1.6 + 5;
    camera.position.set(cx + dist, cy + dist * 0.7, cz + dist);
    camera.lookAt(cx, cy, cz);
    if ("near" in camera) (camera as THREE.PerspectiveCamera).near = 0.1;
    if ("far" in camera) (camera as THREE.PerspectiveCamera).far = dist * 20 + 200;
    camera.updateProjectionMatrix();
  }, [camera, grid]);
  return null;
}

function SceneCapture({ onReady }: { onReady: (gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => { onReady(gl, scene, camera); }, [gl, scene, camera, onReady]);
  return null;
}

const SchematicViewer3D = forwardRef<SchematicViewer3DHandle, Props>(function SchematicViewer3D({
  grid, settings, layerRange, autoRotate = false, interactive = true, hideBadge = false, background, onLoaded,
}, ref) {
  const s = settings ?? DEFAULT_SETTINGS;
  const captureRef = useRef<{ gl: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.Camera } | null>(null);

  useImperativeHandle(ref, () => ({
    exportPNG: (filename = "schematic.png") => {
      const c = captureRef.current;
      if (!c) return;
      c.gl.render(c.scene, c.camera);
      const url = c.gl.domElement.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
    },
    capturePNGBlob: () =>
      new Promise<Blob | null>((resolve) => {
        const c = captureRef.current;
        if (!c) return resolve(null);
        c.gl.render(c.scene, c.camera);
        c.gl.domElement.toBlob((b) => resolve(b), "image/png");
      }),
  }), []);

  return (
    <div className="relative w-full h-full">
      <Canvas
        flat
        shadows={s.shadows}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        camera={{ position: [30, 30, 30], fov: 50 }}
      >
        {background !== null && <color attach="background" args={[background ?? "#0f1115"]} />}
        <ambientLight intensity={s.ambient} />
        <directionalLight castShadow={s.shadows} position={[40, 80, 30]} intensity={s.sun} />
        <directionalLight position={[-30, 30, -40]} intensity={s.sun * 0.4} />
        <Suspense fallback={null}>
          <VoxelMeshes grid={grid} wireframe={s.wireframe} textures={s.textures} layerRange={layerRange} onLoaded={onLoaded} />
        </Suspense>
        {s.grid && (
          <Grid
            args={[Math.max(grid.sizeX, grid.sizeZ) * 2, Math.max(grid.sizeX, grid.sizeZ) * 2]}
            position={[grid.sizeX / 2, 0, grid.sizeZ / 2]}
            cellColor="#3b3f4a"
            sectionColor="#5a6070"
            fadeDistance={Math.max(grid.sizeX, grid.sizeZ) * 6}
            fadeStrength={1.5}
            infiniteGrid
          />
        )}
        <CenterCamera grid={grid} />
        <SceneCapture onReady={(gl, scene, camera) => { captureRef.current = { gl, scene, camera }; }} />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          autoRotate={autoRotate}
          autoRotateSpeed={0.6}
          enabled={interactive}
        />
      </Canvas>
      {!hideBadge && (
        <div className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-1 text-[10px] text-white/80">
          {grid.totalBlocks.toLocaleString()} blocks
        </div>
      )}
    </div>
  );
});

export default SchematicViewer3D;
