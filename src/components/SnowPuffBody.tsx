import { memo, type MutableRefObject, useCallback, useEffect } from "react";
import {
  CuboidCollider,
  type RapierRigidBody,
  RigidBody,
} from "@react-three/rapier";
import type { FlakeData } from "../snowConfig";

interface SnowPuffBodyProps {
  data: FlakeData;
  bodiesRef: MutableRefObject<Map<number, RapierRigidBody>>;
}

export const SnowPuffBody = memo(function SnowPuffBody({
  data,
  bodiesRef,
}: SnowPuffBodyProps) {
  const halfExtent = data.radius * 0.8;

  const setBodyRef = useCallback(
    (body: RapierRigidBody | null) => {
      if (body) {
        bodiesRef.current.set(data.id, body);
      } else {
        bodiesRef.current.delete(data.id);
      }
    },
    [data.id, bodiesRef],
  );

  useEffect(() => {
    return () => {
      bodiesRef.current.delete(data.id);
    };
  }, [data.id, bodiesRef]);

  return (
    <RigidBody
      ref={setBodyRef}
      position={data.spawnPos}
      linearVelocity={data.initialVelocity}
      colliders={false}
      linearDamping={1.45}
      angularDamping={2.4}
      restitution={0.01}
      friction={0.7}
      userData={{ snow: true }}
    >
      <CuboidCollider
        args={[halfExtent, halfExtent, halfExtent]}
        restitution={0.01}
        friction={1.0}
      />
    </RigidBody>
  );
});
