import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Vector3 } from "three";

interface OrbitControlsLike {
  target: Vector3;
  maxDistance: number;
  update: () => void;
}

const offset = new Vector3();

export function ResponsiveCamera() {
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera);
  const controls = useThree(
    (state) => state.controls as OrbitControlsLike | null,
  );
  const baseDistanceRef = useRef<number | null>(null);
  const lastTargetDistRef = useRef<number | null>(null);

  useEffect(() => {
    if (!controls || size.height === 0) return;

    if (baseDistanceRef.current === null) {
      baseDistanceRef.current = camera.position.distanceTo(controls.target) || 31;
    }

    const baseDistance = baseDistanceRef.current;
    const aspect = size.width / size.height;
    const desiredDistance =
      aspect >= 1
        ? baseDistance
        : Math.min(
            72,
            Math.max(
              baseDistance,
              Math.round(28 / (1.11 * Math.max(aspect, 0.42))),
            ),
          );

    // Only raise maxDistance if portrait framing needs more room; never shrink it
    controls.maxDistance = Math.max(controls.maxDistance, desiredDistance + 24);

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
