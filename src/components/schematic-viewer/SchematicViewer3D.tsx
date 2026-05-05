import { Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState, forwardRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import type { VoxelGrid } from "@/lib/schematic/parser";
import { buildBlockMaterials, isTransparentBlock, loadBlockTexture } from "@/lib/schematic/textures";
import { resolveBlockShape, isFullCubeBlock, type BlockPart } from "@/lib/schematic/blockShapes";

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
}

interface Props {
  grid: VoxelGrid;
  settings?: RenderSettings;
}

const DEFAULT_SETTINGS: RenderSettings = {
  ambient: 0.7,
  sun: 0.9,
  wireframe: false,
  shadows: false,
  grid: true,
  textures: true,
};

interface InstanceGroup {
  paletteIndex: number;
  blockId: string;
  positions: Float32Array; // cell origin (x,y,z) per instance
  transparent: boolean;
  fullCube: boolean;
  cross: boolean;
}

function buildExposedInstances(grid: VoxelGrid): InstanceGroup[] {
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;

  const transparentMask = palette.map((b) => isTransparentBlock(b));
  const fullCubeMask = palette.map((b) => isFullCubeBlock(b));
  const crossMask = palette.map((b) => !!resolveBlockShape(b)[0]?.cross);

  const at = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ) return -1;
    return cells[y * sizeX * sizeZ + z * sizeX + x];
  };
  /** A neighbour is "occluding" only if it is a full opaque cube. */
  const occludes = (idx: number) => idx >= 0 && fullCubeMask[idx] && !transparentMask[idx];

  const buckets: Map<number, number[]> = new Map();
  for (let y = 0; y < sizeY; y++) {
    for (let z = 0; z < sizeZ; z++) {
      for (let x = 0; x < sizeX; x++) {
        const pi = cells[y * sizeX * sizeZ + z * sizeX + x];
        if (pi < 0) continue;

        // Only cull full opaque cubes that are completely surrounded by other full opaque cubes.
        if (fullCubeMask[pi]) {
          const surrounded =
            occludes(at(x + 1, y, z)) &&
            occludes(at(x - 1, y, z)) &&
            occludes(at(x, y + 1, z)) &&
            occludes(at(x, y - 1, z)) &&
            occludes(at(x, y, z + 1)) &&
            occludes(at(x, y, z - 1));
          if (surrounded) continue;
        }

        let arr = buckets.get(pi);
        if (!arr) { arr = []; buckets.set(pi, arr); }
        arr.push(x, y, z);
      }
    }
  }

  const result: InstanceGroup[] = [];
  for (const [pi, arr] of buckets) {
    result.push({
      paletteIndex: pi,
      blockId: palette[pi] || "minecraft:stone",
      positions: new Float32Array(arr),
      transparent: transparentMask[pi],
      fullCube: fullCubeMask[pi],
      cross: crossMask[pi],
    });
  }
  result.sort((a, b) => Number(a.transparent) - Number(b.transparent));
  return result;
}

/** Renders instanced box parts for a block id at given cell-origin positions. */
function InstancedBlockParts({
  positions,
  blockId,
  wireframe,
  textures,
}: {
  positions: Float32Array;
  blockId: string;
  wireframe: boolean;
  textures: boolean;
}) {
  const parts = useMemo<BlockPart[]>(() => resolveBlockShape(blockId), [blockId]);
  const [materials, setMaterials] = useState<THREE.Material[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    buildBlockMaterials(blockId).then((mats) => {
      if (!cancelled) setMaterials(mats);
    });
    return () => { cancelled = true; };
  }, [blockId]);

  useEffect(() => {
    return () => { if (materials) materials.forEach((m) => m.dispose()); };
  }, [materials]);

  const effective = useMaterialOverrides(materials, blockId, wireframe, textures);
  if (!materials || !effective) return null;

  return (
    <group>
      {parts.map((part, i) => (
        <PartInstancedMesh
          key={i}
          part={part}
          positions={positions}
          materials={effective}
        />
      ))}
    </group>
  );
}

function hashHsl(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `hsl(${Math.abs(h) % 360}, 55%, 55%)`;
}

function useMaterialOverrides(
  base: THREE.Material[] | null,
  blockId: string,
  wireframe: boolean,
  textures: boolean,
): THREE.Material[] | null {
  return useMemo(() => {
    if (!base) return null;
    if (!wireframe && textures) return base;
    return base.map((m) => {
      const lm = m as THREE.MeshLambertMaterial;
      const clone = lm.clone();
      clone.wireframe = wireframe;
      if (!textures) {
        clone.map = null;
        clone.color = new THREE.Color(hashHsl(blockId));
        clone.needsUpdate = true;
      }
      return clone;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, blockId, wireframe, textures]);
}

function PartInstancedMesh({
  part, positions, materials,
}: { part: BlockPart; positions: Float32Array; materials: THREE.Material[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = positions.length / 3;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const ox = part.offset[0] + part.size[0] / 2;
    const oy = part.offset[1] + part.size[1] / 2;
    const oz = part.offset[2] + part.size[2] / 2;
    for (let i = 0; i < count; i++) {
      dummy.position.set(
        positions[i * 3] + ox,
        positions[i * 3 + 1] + oy,
        positions[i * 3 + 2] + oz,
      );
      dummy.rotation.set(0, part.rotY ?? 0, 0);
      dummy.scale.set(part.size[0], part.size[1], part.size[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [part, positions, count]);

  if (part.cross) {
    return (
      <CrossInstancedMesh part={part} positions={positions} material={materials[0]} />
    );
  }

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined as unknown as THREE.BufferGeometry, materials as unknown as THREE.Material, count]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}

/** Renders a billboard "cross" (two intersecting quads) used for flowers/grass. */
function CrossInstancedMesh({
  part, positions, material,
}: { part: BlockPart; positions: Float32Array; material: THREE.Material }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = positions.length / 3;
  const [crossTex, setCrossTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadBlockTexture(part.faces.top).then((t) => { if (!cancelled) setCrossTex(t); });
    return () => { cancelled = true; };
  }, [part.faces.top]);

  const geometry = useMemo(() => {
    // Two perpendicular quads forming an X
    const g = new THREE.BufferGeometry();
    const s = 0.5; // half size of a 1x1 plane
    const verts = new Float32Array([
      // plane 1 (x-axis aligned), 2 tris
      -s, -s, 0,  s, -s, 0,  s,  s, 0,
      -s, -s, 0,  s,  s, 0, -s,  s, 0,
      // plane 2 (z-axis aligned)
       0, -s, -s,  0, -s,  s,  0,  s,  s,
       0, -s, -s,  0,  s,  s,  0,  s, -s,
    ]);
    const uvs = new Float32Array([
      0,0, 1,0, 1,1,
      0,0, 1,1, 0,1,
      0,0, 1,0, 1,1,
      0,0, 1,1, 0,1,
    ]);
    g.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return g;
  }, []);

  const mat = useMemo(() => {
    if (!crossTex) return null;
    return new THREE.MeshLambertMaterial({
      map: crossTex,
      transparent: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      color: part.faces.tint ? new THREE.Color(part.faces.tint) : 0xffffff,
    });
  }, [crossTex, part.faces.tint]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.set(positions[i * 3] + 0.5, positions[i * 3 + 1] + 0.5, positions[i * 3 + 2] + 0.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions, count]);

  useEffect(() => () => { if (mat) mat.dispose(); }, [mat]);

  if (!mat) return null;
  return (
    <instancedMesh ref={meshRef} args={[geometry, mat, count]} />
  );
}

function VoxelMeshes({ grid, wireframe, textures }: { grid: VoxelGrid; wireframe: boolean; textures: boolean }) {
  const groups = useMemo(() => buildExposedInstances(grid), [grid]);
  return (
    <group>
      {groups.map((g) => (
        <InstancedBlockParts
          key={g.paletteIndex}
          positions={g.positions}
          blockId={g.blockId}
          wireframe={wireframe}
          textures={textures}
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

const SchematicViewer3D = forwardRef<SchematicViewer3DHandle, Props>(function SchematicViewer3D({ grid, settings }, ref) {
  const s = settings ?? DEFAULT_SETTINGS;
  const totalExposed = useMemo(() => {
    const groups = buildExposedInstances(grid);
    return groups.reduce((s, g) => s + g.positions.length / 3, 0);
  }, [grid]);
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
  }), []);

  return (
    <div className="relative w-full h-full">
      <Canvas
        shadows={s.shadows}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        camera={{ position: [30, 30, 30], fov: 50 }}
      >
        <color attach="background" args={["#0f1115"]} />
        <ambientLight intensity={s.ambient} />
        <directionalLight castShadow={s.shadows} position={[40, 80, 30]} intensity={s.sun} />
        <directionalLight position={[-30, 30, -40]} intensity={s.sun * 0.4} />
        <Suspense fallback={null}>
          <VoxelMeshes grid={grid} wireframe={s.wireframe} textures={s.textures} />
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
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>
      <div className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-1 text-[10px] text-white/80">
        {totalExposed.toLocaleString()} visible blocks
      </div>
    </div>
  );
});

export default SchematicViewer3D;
