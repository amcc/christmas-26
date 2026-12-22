import { useEffect, useMemo } from "react";
import { RigidBody } from "@react-three/rapier";
import type { BufferGeometry } from "three";
import {
  FontLoader,
  type FontData,
} from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import droidSansBold from "three/examples/fonts/droid/droid_sans_bold.typeface.json";
import { BACKGROUND_LINES, FLOOR_Y } from "../snowConfig";

const font = new FontLoader().parse(droidSansBold as unknown as FontData);

function buildLayerGeometry(
  lines: string[],
  size: number,
  depth: number,
  baseZ: number,
  lineZStep = 0,
  baseY = 0,
  lineYStep = size,
): BufferGeometry | null {
  if (lines.length === 0) return null;

  const lineGeos: BufferGeometry[] = [];

  // Stack lines bottom-to-top using baseY + step * lineYStep and baseZ - step * lineZStep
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
        baseY + step * lineYStep - min.y,
        -(min.z + max.z) / 2 + baseZ - step * lineZStep,
      );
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
  size = 3.2,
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
        size,
        size,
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
      {backGeometry && (
        <mesh geometry={backGeometry} renderOrder={0}>
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.88}
            depthWrite
            roughness={0.38}
            metalness={0.05}
            clearcoat={0.5}
            clearcoatRoughness={0.28}
            sheen={0.65}
            sheenRoughness={0.45}
            sheenColor="#ffffff"
            emissive="#e8f2ff"
            emissiveIntensity={0.08}
            envMapIntensity={1.1}
          />
        </mesh>
      )}
      {frontGeometry && (
        <mesh geometry={frontGeometry} renderOrder={1}>
          <meshPhysicalMaterial
            color="#99c3f6"
            transparent
            opacity={0.78}
            depthWrite
            roughness={0.28}
            metalness={0.05}
            clearcoat={0.8}
            clearcoatRoughness={0.18}
            sheen={0.6}
            sheenRoughness={0.4}
            sheenColor="#dff0ff"
            emissive="#dcecff"
            emissiveIntensity={0.06}
            envMapIntensity={1.2}
          />
        </mesh>
      )}
    </RigidBody>
  );
}
