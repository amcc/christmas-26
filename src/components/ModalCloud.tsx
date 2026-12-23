import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Cloud, Clouds, Environment } from "@react-three/drei";
import * as THREE from "three";

const TOTAL_SEGMENTS = 30;
const PAD_PX = 32;
const SLAB_DEPTH = 0.42;
const BEVEL_SIZE = 0.1;

function createSlabGeometry(
  width: number,
  height: number,
): THREE.ExtrudeGeometry {
  const w = Math.max(0.5, width - BEVEL_SIZE * 2);
  const h = Math.max(0.5, height - BEVEL_SIZE * 2);
  const r = Math.min(w, h) * 0.001;
  const hw = w / 2;
  const hh = h / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: SLAB_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: BEVEL_SIZE,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.translate(0, 0, -SLAB_DEPTH / 2);
  geo.computeVertexNormals();
  return geo;
}

function MiniCloud({
  position,
  scale,
}: {
  position: [number, number, number];
  scale: number;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;
    group.position.x = position[0] + Math.sin(t * 0.6) * 0.12;
    group.position.y = position[1] + Math.sin(t * 0.9) * 0.08;
  });

  return (
    <Clouds
      limit={TOTAL_SEGMENTS}
      range={TOTAL_SEGMENTS}
      material={THREE.MeshLambertMaterial}
      renderOrder={2}
    >
      <group ref={groupRef} position={position} scale={scale}>
        <Cloud
          seed={10}
          segments={18}
          bounds={[3.4, 0.75, 1.0]}
          volume={3.4}
          growth={0.85}
          speed={0.22}
          opacity={0.98}
          color="#f5a3ff"
          position={[0, 0.25, 0]}
        />
        <Cloud
          seed={20}
          segments={12}
          bounds={[2.6, 0.55, 0.9]}
          volume={2.7}
          growth={0.65}
          speed={0.26}
          opacity={0.9}
          color="#b88cf5"
          position={[0, -0.32, 0.12]}
        />
      </group>
    </Clouds>
  );
}

function IceSlabScene({ cloudSlotHeight }: { cloudSlotHeight: number }) {
  const size = useThree((state) => state.size);
  const viewport = useThree((state) => state.viewport);
  const tiltRef = useRef<THREE.Group>(null);

  const safeW = Math.max(1, size.width);
  const safeH = Math.max(1, size.height);
  const slabW =
    Math.round(
      viewport.width * (Math.max(1, safeW - PAD_PX * 2) / safeW) * 100,
    ) / 100;
  const slabH =
    Math.round(
      viewport.height * (Math.max(1, safeH - PAD_PX * 2) / safeH) * 100,
    ) / 100;
  const cloudSlotWorld = viewport.height * (cloudSlotHeight / safeH);
  const cloudY = slabH / 2 - cloudSlotWorld * 0.52;
  const cloudScale = Math.min(0.46, slabW * 0.09);

  const slabGeometry = useMemo(
    () => createSlabGeometry(slabW, slabH),
    [slabW, slabH],
  );

  useEffect(() => {
    return () => {
      slabGeometry.dispose();
    };
  }, [slabGeometry]);

  useFrame((state) => {
    const group = tiltRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;
    group.rotation.y = Math.sin(t * 0.5) * 0.1;
    group.rotation.x = 0.04 + Math.cos(t * 0.4) * 0.03;
  });

  return (
    <>
      <ambientLight intensity={Math.PI * 0.25} color="#eef7ff" />
      <directionalLight position={[0, 8, 4]} color="#d83bff" intensity={1.8} />
      <directionalLight position={[6, 1, 5]} color="#996dff" intensity={1.2} />
      <directionalLight position={[-6, 0, 4]} color="#f5e35b" intensity={1.1} />

      <group ref={tiltRef}>
        <mesh geometry={slabGeometry} renderOrder={1}>
          <meshPhysicalMaterial
            color="#eef7ff"
            transparent
            opacity={0.82}
            depthWrite
            roughness={0.28}
            metalness={0.05}
            clearcoat={0.8}
            clearcoatRoughness={0.18}
            sheen={0.6}
            sheenRoughness={0.4}
            sheenColor="#dff0ff"
            emissive="#dcecff"
            emissiveIntensity={0.08}
            envMapIntensity={1.2}
          />
        </mesh>

        <pointLight
          position={[0, cloudY + 0.9, 1.4]}
          color="#ffae8f"
          distance={4.2}
          intensity={10}
        />
        <MiniCloud position={[0, cloudY, 0.55]} scale={cloudScale} />
      </group>

      <Suspense fallback={null}>
        <Environment files="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/snowy_field_1k.hdr" />
      </Suspense>
    </>
  );
}

interface ModalCloudProps {
  cloudSlotHeight?: number;
}

export function ModalCloud({ cloudSlotHeight = 130 }: ModalCloudProps) {
  return (
    <div
      style={{
        position: "absolute",
        inset: -PAD_PX,
        zIndex: 0,
        pointerEvents: "none",
      }}
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 10], fov: 38 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
      >
        <Suspense fallback={null}>
          <IceSlabScene cloudSlotHeight={cloudSlotHeight} />
        </Suspense>
      </Canvas>
    </div>
  );
}
