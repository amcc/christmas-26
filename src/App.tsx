import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  OrbitControls,
  PerspectiveCamera,
  Stats,
} from "@react-three/drei";
import { BackdropSphere } from "./components/BackdropSphere";
import { ResponsiveCamera } from "./components/ResponsiveCamera";
import { SceneOverlay } from "./components/SceneOverlay";
import { SnowScene } from "./components/SnowScene";
import {
  FLOOR_Y,
  getNameFromUrl,
  IS_COARSE_POINTER,
  isDebugEnabled,
} from "./snowConfig";

export function App() {
  const name = useMemo(() => getNameFromUrl(), []);
  const showStats = useMemo(() => isDebugEnabled(), []);
  const gustRef = useRef<(() => void) | null>(null);

  const handleGust = useCallback(() => {
    gustRef.current?.();
  }, []);

  useEffect(() => {
    document.title = `Merry Christmas, ${name}`;
  }, [name]);

  return (
    <>
      <Canvas
        dpr={IS_COARSE_POINTER ? [1, 1.5] : [1, 2]}
        gl={{ powerPreference: "high-performance" }}
      >
        {showStats && <Stats />}
        <ambientLight intensity={Math.PI / 10.0} />
        <PerspectiveCamera
          makeDefault
          position={[0, 1.0, 31]}
          fov={58}
          onUpdate={(self) => self.lookAt(0, 0.5, 0)}
        >
          <spotLight
            position={[0, 40, 2]}
            color="#d83bff"
            angle={0.5}
            decay={1}
            distance={45}
            penumbra={1}
            intensity={1400}
          />
          <spotLight
            position={[-19, 0, -8]}
            color="#ffee6b"
            angle={0.25}
            decay={0.75}
            distance={185}
            penumbra={1}
            intensity={90}
          />
          <spotLight
            position={[19, 0, 8]}
            color="#c5e0f4"
            angle={0.95}
            decay={0.75}
            distance={185}
            penumbra={1}
            intensity={30}
          />
        </PerspectiveCamera>

        <Suspense fallback={null}>
          <SnowScene name={name} gustRef={gustRef} />
        </Suspense>

        {/* Seamless studio backdrop sphere */}
        <BackdropSphere color="#c8dcf0" roughness={0.1} />

        {/* Soft ground contact shadows */}
        <ContactShadows
          renderOrder={-1}
          opacity={0.32}
          color="black"
          position={[0, FLOOR_Y, 0]}
          scale={45}
          blur={2.4}
          far={32}
          resolution={IS_COARSE_POINTER ? 128 : 256}
          smooth={!IS_COARSE_POINTER}
        />

        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={9}
          maxDistance={156}
          minPolarAngle={Math.PI / 3.4}
          maxPolarAngle={Math.PI / 1.92}
          target={[0, 0.5, 0]}
        />
        <ResponsiveCamera />

        <Suspense fallback={null}>
          <Environment
            files="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/snowy_field_1k.hdr"
            environmentRotation={[0, 0, 0]}
          />
        </Suspense>
      </Canvas>
      <SceneOverlay onGust={handleGust} />
    </>
  );
}

export default App;
