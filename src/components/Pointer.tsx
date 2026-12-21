import { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BallCollider,
  type RapierCollider,
  type RapierRigidBody,
  RigidBody,
} from "@react-three/rapier";
import * as THREE from "three";

const ACTIVE_TIMEOUT_MS = 250;
const pointerVec = new THREE.Vector3();
const pointerDir = new THREE.Vector3();

export function Pointer() {
  const ref = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const lastActivity = useRef<number | null>(null);
  const canvas = useThree((state) => state.gl.domElement);

  useLayoutEffect(() => {
    collider.current?.setEnabled(false);

    const activate = () => {
      lastActivity.current = performance.now();
    };
    const deactivate = () => {
      lastActivity.current = null;
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") deactivate();
    };

    canvas.addEventListener("pointermove", activate);
    canvas.addEventListener("pointerdown", activate);
    canvas.addEventListener("pointerleave", deactivate);
    canvas.addEventListener("pointercancel", deactivate);
    canvas.addEventListener("pointerup", onPointerUp);

    return () => {
      canvas.removeEventListener("pointermove", activate);
      canvas.removeEventListener("pointerdown", activate);
      canvas.removeEventListener("pointerleave", deactivate);
      canvas.removeEventListener("pointercancel", deactivate);
      canvas.removeEventListener("pointerup", onPointerUp);
    };
  }, [canvas]);

  useFrame(({ pointer, camera }) => {
    const body = ref.current;
    const shape = collider.current;
    if (!body || !shape) return;

    const active =
      lastActivity.current !== null &&
      performance.now() - lastActivity.current < ACTIVE_TIMEOUT_MS;
    if (!active) {
      if (shape.isEnabled()) shape.setEnabled(false);
      return;
    }

    pointerVec.set(pointer.x, pointer.y, 0.5).unproject(camera);
    pointerDir.copy(pointerVec).sub(camera.position).normalize();
    pointerVec.add(pointerDir.multiplyScalar(camera.position.length()));

    if (!shape.isEnabled()) {
      body.setTranslation(pointerVec, true);
      shape.setEnabled(true);
    }
    body.setNextKinematicTranslation(pointerVec);
  });

  return (
    <RigidBody
      ref={ref}
      type="kinematicPosition"
      colliders={false}
      userData={{ cloud: true }}
    >
      <BallCollider ref={collider} args={[1.8]} />
    </RigidBody>
  );
}
