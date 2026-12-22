import {
  type MutableRefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import type { RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import {
  CLOUD_TEXTURE_URL,
  FLOOR_Y,
  MAX_FLAKES,
  type FlakeData,
} from "../snowConfig";

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();
const tmpImpulse = { x: 0, y: 0, z: 0 };

// Each lobe is [offsetX, offsetY, size, angleRad, alpha] inside a 256x256 tile
const TILE_LAYOUTS: [number, number, number, number, number][][] = [
  [
    [-0.13, 0.03, 0.64, 0.25, 0.85],
    [0.14, -0.04, 0.56, 2.35, 0.82],
  ],
  [
    [-0.11, 0.09, 0.54, 1.1, 0.8],
    [0.12, 0.07, 0.52, 3.4, 0.8],
    [0.0, -0.11, 0.58, 5.1, 0.85],
  ],
  [
    [-0.09, -0.02, 0.68, 4.1, 0.88],
    [0.19, 0.08, 0.44, 0.9, 0.78],
    [0.05, -0.14, 0.42, 2.8, 0.72],
  ],
  [
    [-0.15, -0.1, 0.52, 0.6, 0.78],
    [0.01, 0.01, 0.6, 2.1, 0.84],
    [0.16, 0.1, 0.48, 4.6, 0.78],
  ],
];

function createPuffAtlas(sourceTexture: THREE.Texture) {
  const size = 512;
  const tile = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = sourceTexture.image as
    | (CanvasImageSource & { width?: number; height?: number })
    | undefined;

  if (ctx && img) {
    const iw = img.width ?? 1;
    const ih = img.height ?? 1;
    const maxDim = Math.max(iw, ih) || 1;
    const aspectW = iw / maxDim;
    const aspectH = ih / maxDim;

    TILE_LAYOUTS.forEach((lobes, idx) => {
      const tx = (idx % 2) * tile;
      const ty = Math.floor(idx / 2) * tile;
      ctx.save();
      ctx.beginPath();
      ctx.rect(tx, ty, tile, tile);
      ctx.clip();

      for (const [ox, oy, lobeScale, angle, alpha] of lobes) {
        const drawW = tile * lobeScale * aspectW;
        const drawH = tile * lobeScale * aspectH;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(tx + tile * (0.5 + ox), ty + tile * (0.5 + oy));
        ctx.rotate(angle);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }
      ctx.restore();
    });
  }

  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.generateMipmaps = false;
  atlas.minFilter = THREE.LinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  return atlas;
}

function createPuffGeometry(flakes: FlakeData[]) {
  // Flat in XZ facing -Y: preserves CCW winding in shader billboard and ContactShadows
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2);
  const uvData = new Float32Array(MAX_FLAKES * 4);
  flakes.forEach((f, i) => uvData.set(f.uvTransform, i * 4));
  geo.setAttribute("aUvTransform", new THREE.InstancedBufferAttribute(uvData, 4));
  return geo;
}

function createPuffMaterial(atlasTexture: THREE.Texture) {
  const mat = new THREE.MeshLambertMaterial({
    color: "#ffffff",
    map: atlasTexture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute vec4 aUvTransform;\n` +
      shader.vertexShader
        .replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
          #ifdef USE_MAP
            vMapUv = vMapUv * aUvTransform.zw + aUvTransform.xy;
          #endif`,
        )
        .replace(
          "#include <defaultnormal_vertex>",
          "vec3 transformedNormal = vec3(0.0, 0.0, 1.0);",
        )
        .replace(
          "#include <project_vertex>",
          `vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
          mvPosition.xy += (mat3(instanceMatrix) * transformed).xz;
          gl_Position = projectionMatrix * mvPosition;`,
        );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      diffuseColor.a = min(1.0, diffuseColor.a * 1.15);
      if (diffuseColor.a < 0.01) discard;`,
    );
  };

  return mat;
}

function setPuffMatrix(
  mesh: THREE.InstancedMesh,
  id: number,
  x: number,
  y: number,
  z: number,
  angle: number,
  [sx, sy]: [number, number],
) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(0, angle, 0);
  dummy.scale.set(sx, 1, sy);
  dummy.updateMatrix();
  mesh.setMatrixAt(id, dummy.matrix);
}

interface SnowPuffsProps {
  flakes: FlakeData[];
  spawnedCount: number;
  bodiesRef: MutableRefObject<Map<number, RapierRigidBody>>;
  awakeIdsRef: MutableRefObject<Set<number>>;
}

export function SnowPuffs({
  flakes,
  spawnedCount,
  bodiesRef,
  awakeIdsRef,
}: SnowPuffsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  // Shared with drei's <Clouds>, so do not dispose cloudTexture on unmount
  const cloudTexture = useTexture(CLOUD_TEXTURE_URL);
  const atlasTexture = useMemo(() => createPuffAtlas(cloudTexture), [cloudTexture]);
  const geometry = useMemo(() => createPuffGeometry(flakes), [flakes]);
  const material = useMemo(() => createPuffMaterial(atlasTexture), [atlasTexture]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      atlasTexture.dispose();
    };
  }, [geometry, material, atlasTexture]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    flakes.forEach((f, i) => {
      // Zero-scale until synced from its live physics body
      setPuffMatrix(mesh, i, ...f.spawnPos, f.baseAngle, [0, 0]);
      mesh.setColorAt(i, tmpColor.set(f.color));
    });
    // Ensure any already-sleeping bodies after HMR/remount sync once
    bodiesRef.current.forEach((_, id) => awakeIdsRef.current.add(id));
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [flakes, bodiesRef, awakeIdsRef]);

  useLayoutEffect(() => {
    if (meshRef.current) meshRef.current.count = spawnedCount;
  }, [spawnedCount]);

  useFrame((state, rawDelta) => {
    const mesh = meshRef.current;
    const awakeIds = awakeIdsRef.current;
    if (!mesh || awakeIds.size === 0) return;

    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    let dirty = false;

    awakeIds.forEach((id) => {
      const body = bodiesRef.current.get(id);
      if (!body) {
        awakeIds.delete(id);
        return;
      }
      try {
        const sleeping = body.isSleeping();
        const f = flakes[id];
        const pos = body.translation();

        if (!sleeping) {
          if (pos.y > FLOOR_Y + f.radius * 1.4 && body.linvel().y < -0.35) {
            const m = body.mass();
            tmpImpulse.x = Math.sin(t * f.swayFreq + f.phase) * f.swayAmp * m * dt;
            tmpImpulse.z =
              Math.cos(t * f.swayFreq * 0.8 + f.phase) * f.swayAmp * 0.65 * m * dt;
            body.applyImpulse(tmpImpulse, false);
          }
        } else {
          awakeIds.delete(id);
        }

        const roll = f.baseAngle + (f.spawnPos[1] - pos.y) * f.spinRate;
        setPuffMatrix(mesh, id, pos.x, pos.y, pos.z, roll, f.scale);
        dirty = true;
      } catch {
        awakeIds.delete(id);
      }
    });

    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      renderOrder={2}
      args={[geometry, material, MAX_FLAKES]}
      frustumCulled={false}
    />
  );
}
