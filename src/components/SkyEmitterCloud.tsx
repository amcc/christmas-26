import { useRef } from "react";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { Cloud, Clouds } from "@react-three/drei";
import * as THREE from "three";
import { CLOUD_Y, IS_COARSE_POINTER } from "../snowConfig";

const CROWN_SEGMENTS = IS_COARSE_POINTER ? 24 : 40;
const BELLY_SEGMENTS = IS_COARSE_POINTER ? 18 : 30;
const TOTAL_SEGMENTS = CROWN_SEGMENTS + BELLY_SEGMENTS;

interface SkyEmitterCloudProps {
  onClick: () => void;
}

export function SkyEmitterCloud({ onClick }: SkyEmitterCloudProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;
    group.position.x = Math.sin(t * 0.25) * 0.4;
    group.position.y = Math.sin(t * 0.35) * 0.15;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    onClick();
  };

  return (
    <Clouds
      limit={TOTAL_SEGMENTS}
      range={TOTAL_SEGMENTS}
      material={THREE.MeshLambertMaterial}
    >
      <group ref={groupRef}>
        {/* Invisible click hitbox spanning the full cloud silhouette */}
        <mesh
          position={[0, CLOUD_Y, 0]}
          scale={[10.2, 2.5, 2.8]}
          onClick={handleClick}
        >
          <sphereGeometry args={[1, 16, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Upper fluffy sunlit crown */}
        <Cloud
          seed={10}
          segments={CROWN_SEGMENTS}
          bounds={[10.2, 1.7, 2.8]}
          volume={7.4}
          growth={2.4}
          speed={0.14}
          opacity={0.92}
          color="#ffffff"
          position={[0, CLOUD_Y + 0.5, 0]}
        />

        {/* Shaded billowing underbelly where snow emerges */}
        <Cloud
          seed={20}
          segments={BELLY_SEGMENTS}
          bounds={[6.4, 1.3, 2.4]}
          volume={6.0}
          growth={2.0}
          speed={0.18}
          opacity={0.78}
          color="#e4ecf5"
          position={[0, CLOUD_Y - 0.5, 0.15]}
        />
      </group>
    </Clouds>
  );
}
