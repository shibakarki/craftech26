import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import type { VoxelGrid } from "@/lib/schematic/parser";
import { buildBlockMaterials, isTransparentBlock } from "@/lib/schematic/textures";

interface Props {
  grid: VoxelGrid;
}

interface InstanceGroup {
  paletteIndex: number;
  blockId: string;
  positions: Float32Array;
  transparent: boolean;
}

function buildExposedInstances(grid: VoxelGrid): InstanceGroup[] {
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;

  // Pre-compute which palette entries are transparent so culling treats them as air-like.
  const transparentMask = palette.map((b) => isTransparentBlock(b));

  const buckets: Map<number, number[]> = new Map();
  const at = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ) return -1;
    return cells[y * sizeX * sizeZ + z * sizeX + x];
  };
  const isAirOrTransparent = (idx: number) => idx < 0 || transparentMask[idx];

  for (let y = 0; y < sizeY; y++) {
    for (let z = 0; z < sizeZ; z++) {
      for (let x = 0; x < sizeX; x++) {
        const pi = cells[y * sizeX * sizeZ + z * sizeX + x];
        if (pi < 0) continue;

        const exposed =
          isAirOrTransparent(at(x + 1, y, z)) ||
          isAirOrTransparent(at(x - 1, y, z)) ||
          isAirOrTransparent(at(x, y + 1, z)) ||
          isAirOrTransparent(at(x, y - 1, z)) ||
          isAirOrTransparent(at(x, y, z + 1)) ||
          isAirOrTransparent(at(x, y, z - 1));
        if (!exposed) continue;

        let arr = buckets.get(pi);
        if (!arr) { arr = []; buckets.set(pi, arr); }
        arr.push(x + 0.5, y + 0.5, z + 0.5);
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
    });
  }
  // Render opaque first, transparent last for correct blending.
  result.sort((a, b) => Number(a.transparent) - Number(b.transparent));
  return result;
}

function InstancedTexturedCubes({
  positions,
  blockId,
}: {
  positions: Float32Array;
  blockId: string;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [materials, setMaterials] = useState<THREE.Material[] | null>(null);
  const count = positions.length / 3;

  useEffect(() => {
    let cancelled = false;
    buildBlockMaterials(blockId).then((mats) => {
      if (!cancelled) setMaterials(mats);
    });
    return () => {
      cancelled = true;
    };
  }, [blockId]);

  useEffect(() => {
    return () => {
      if (materials) materials.forEach((m) => m.dispose());
    };
  }, [materials]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions, count, materials]);

  if (!materials) return null;

  return (
    // @ts-expect-error InstancedMesh accepts Material[] when geometry has groups (BoxGeometry has 6).
    <instancedMesh ref={meshRef} args={[undefined, materials, count]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}

function VoxelMeshes({ grid }: Props) {
  const groups = useMemo(() => buildExposedInstances(grid), [grid]);
  return (
    <group>
      {groups.map((g) => (
        <InstancedTexturedCubes
          key={g.paletteIndex}
          positions={g.positions}
          blockId={g.blockId}
        />
      ))}
    </group>
  );
}

function CenterCamera({ grid }: Props) {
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

export default function SchematicViewer3D({ grid }: Props) {
  const totalExposed = useMemo(() => {
    const groups = buildExposedInstances(grid);
    return groups.reduce((s, g) => s + g.positions.length / 3, 0);
  }, [grid]);

  return (
    <div className="relative w-full h-full">
      <Canvas
        shadows={false}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [30, 30, 30], fov: 50 }}
      >
        <color attach="background" args={["#0f1115"]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[40, 80, 30]} intensity={0.9} />
        <directionalLight position={[-30, 30, -40]} intensity={0.35} />
        <Suspense fallback={null}>
          <VoxelMeshes grid={grid} />
        </Suspense>
        <Grid
          args={[Math.max(grid.sizeX, grid.sizeZ) * 2, Math.max(grid.sizeX, grid.sizeZ) * 2]}
          position={[grid.sizeX / 2, 0, grid.sizeZ / 2]}
          cellColor="#3b3f4a"
          sectionColor="#5a6070"
          fadeDistance={Math.max(grid.sizeX, grid.sizeZ) * 6}
          fadeStrength={1.5}
          infiniteGrid
        />
        <CenterCamera grid={grid} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>
      <div className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-1 text-[10px] text-white/80">
        {totalExposed.toLocaleString()} visible blocks
      </div>
    </div>
  );
}
