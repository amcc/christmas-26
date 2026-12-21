import { useEffect, useMemo } from "react";
import { MeshTransmissionMaterial } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import type { BufferGeometry } from "three";
import {
  FontLoader,
  type FontData,
} from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import droidSansBold from "three/examples/fonts/droid/droid_sans_bold.typeface.json";
import { BACKGROUND_LINES, FLOOR_Y, IS_COARSE_POINTER } from "../snowConfig";

const font = new FontLoader().parse(droidSansBold as unknown as FontData);

function buildLayerGeometry(
  lines: string[],
  size: number,
  depth: number,
  baseZ: number,
  lineZStep = 0,
): BufferGeometry | null {
  if (lines.length === 0) return null;

  const lineGeos: BufferGeometry[] = [];
  let cursorY = 0;

  // Stack lines bottom-to-top so the lowest line sits flush at y = 0;
  // each higher line steps farther back in Z by lineZStep
  for (let i = lines.length - 1; i >= 0; i--) {
    const step = lines.length - 1 - i;
    const geo = new TextGeometry(lines[i], {
      font,
      size,
      depth,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.12,
      bevelOffset: 0,
      bevelSegments: 3,
    });
    geo.computeBoundingBox();
    if (geo.boundingBox) {
      const { min, max } = geo.boundingBox;
      geo.translate(
        -(min.x + max.x) / 2,
        cursorY - min.y,
        -(min.z + max.z) / 2 + baseZ - step * lineZStep,
      );
      cursorY += max.y - min.y + size * 0.32;
    }
    lineGeos.push(geo);
  }

  if (lineGeos.length === 1) return lineGeos[0];

  const merged = mergeGeometries(lineGeos, false);
  lineGeos.forEach((geo) => geo.dispose());
  return merged;
}

interface GlassWordProps {
  name: string;
  backgroundLines?: string[];
  size?: number;
  depth?: number;
  frontZ?: number;
  backZ?: number;
  backLineZStep?: number;
}

export function GlassWord({
  name,
  backgroundLines = BACKGROUND_LINES,
  size = 4.2,
  depth = 1.4,
  frontZ = 2.5,
  backZ = -4.5,
  backLineZStep = 3.5,
}: GlassWordProps) {
  const { frontGeometry, backGeometry } = useMemo(() => {
    return {
      frontGeometry: buildLayerGeometry(
        name ? [name] : [],
        size,
        depth,
        frontZ,
      ),
      backGeometry: buildLayerGeometry(
        backgroundLines,
        size,
        depth,
        backZ,
        backLineZStep,
      ),
    };
  }, [name, backgroundLines, size, depth, frontZ, backZ, backLineZStep]);

  useEffect(() => {
    return () => {
      frontGeometry?.dispose();
      backGeometry?.dispose();
    };
  }, [frontGeometry, backGeometry]);

  if (!frontGeometry && !backGeometry) return null;

  return (
    <RigidBody
      type="fixed"
      colliders="trimesh"
      position={[0, FLOOR_Y, 0]}
      friction={1.2}
      restitution={0.01}
    >
      {frontGeometry && (
        <mesh geometry={frontGeometry}>
          <MeshTransmissionMaterial
            samples={IS_COARSE_POINTER ? 2 : 4}
            resolution={IS_COARSE_POINTER ? 192 : 256}
            transmission={1}
            roughness={0.08}
            thickness={1.6}
            ior={1.45}
            chromaticAberration={0.05}
            anisotropy={0.12}
            distortion={0}
            clearcoat={1}
            clearcoatRoughness={0.06}
            attenuationDistance={3.5}
            attenuationColor="#e8f4ff"
            color="#ffffff"
          />
        </mesh>
      )}
      {backGeometry && (
        <mesh geometry={backGeometry}>
          <meshPhysicalMaterial
            color="#ffffff"
            roughness={0.08}
            metalness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.2}
          />
        </mesh>
      )}
    </RigidBody>
  );
}
