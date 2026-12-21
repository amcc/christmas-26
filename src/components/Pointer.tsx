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
    const activePointers = new Set<number>();

    const activate = () => {
      lastActivity.current = performance.now();
    };
    const deactivate = () => {
      lastActivity.current = null;
    };
    const onPointerDown = (event: PointerEvent) => {
      activePointers.add(event.pointerId);
      if (activePointers.size > 1) {
        deactivate();
      } else if (event.isPrimary) {
        activate();
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!event.isPrimary || activePointers.size > 1) return;
      activate();
    };
    const onPointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      if (event.pointerType !== "mouse" && activePointers.size === 0) {
        deactivate();
      }
    };
    const onPointerLeave = () => {
      activePointers.clear();
      deactivate();
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerup", onPointerUp);

    return () => {
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointercancel", onPointerUp);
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
