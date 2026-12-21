import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Vector3 } from "three";

interface OrbitControlsLike {
  target: Vector3;
  maxDistance: number;
  update: () => void;
}

const DEFAULT_DISTANCE = 21;
const offset = new Vector3();

export function ResponsiveCamera() {
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera);
  const controls = useThree(
    (state) => state.controls as OrbitControlsLike | null,
  );
  const lastTargetDistRef = useRef<number | null>(null);

  useEffect(() => {
    if (!controls || size.height === 0) return;
    const aspect = size.width / size.height;
    const desiredDistance =
      aspect >= 1
        ? DEFAULT_DISTANCE
        : Math.min(46, Math.max(DEFAULT_DISTANCE, Math.round(23 / (1.11 * Math.max(aspect, 0.42)))));

    controls.maxDistance = Math.max(36, desiredDistance + 12);

    if (lastTargetDistRef.current === desiredDistance) return;
    lastTargetDistRef.current = desiredDistance;

    offset.copy(camera.position).sub(controls.target);
    if (offset.lengthSq() === 0) {
      offset.set(0, 0.5, 1);
    }
    offset.setLength(desiredDistance);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }, [size.width, size.height, camera, controls]);

  return null;
}
