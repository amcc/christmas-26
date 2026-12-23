import { useCallback, useEffect, useRef } from "react";

type DeviceMotionEventWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

const SHAKE_THRESHOLD = 14; // m/s^2 linear acceleration
const GRAVITY_DELTA_THRESHOLD = 18; // m/s^2 fallback delta when gravity is included
const SHAKE_COOLDOWN_MS = 800;

export function useShake(onShake: () => void) {
  const onShakeRef = useRef(onShake);
  const lastShakeRef = useRef(0);
  const lastGravityRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const listeningRef = useRef(false);

  useEffect(() => {
    onShakeRef.current = onShake;
  }, [onShake]);

  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const now = performance.now();
    if (now - lastShakeRef.current < SHAKE_COOLDOWN_MS) return;

    let shaken = false;
    const acc = event.acceleration;

    if (acc && (acc.x !== null || acc.y !== null || acc.z !== null)) {
      const magnitude = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      shaken = magnitude >= SHAKE_THRESHOLD;
    } else if (event.accelerationIncludingGravity) {
      const g = event.accelerationIncludingGravity;
      const x = g.x ?? 0;
      const y = g.y ?? 0;
      const z = g.z ?? 0;
      const prev = lastGravityRef.current;
      lastGravityRef.current = { x, y, z };

      if (prev) {
        const delta = Math.hypot(x - prev.x, y - prev.y, z - prev.z);
        shaken = delta >= GRAVITY_DELTA_THRESHOLD;
      }
    }

    if (shaken) {
      lastShakeRef.current = now;
      navigator.vibrate?.(30);
      onShakeRef.current();
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") {
      return;
    }

    const dme = DeviceMotionEvent as DeviceMotionEventWithPermission;
    // Android / non-iOS browsers allow listening immediately without a permission prompt
    if (typeof dme.requestPermission !== "function") {
      window.addEventListener("devicemotion", handleMotion);
      listeningRef.current = true;
    }

    return () => {
      if (listeningRef.current) {
        window.removeEventListener("devicemotion", handleMotion);
        listeningRef.current = false;
      }
    };
  }, [handleMotion]);

  const enableMotion = useCallback(async () => {
    if (
      listeningRef.current ||
      typeof window === "undefined" ||
      typeof DeviceMotionEvent === "undefined"
    ) {
      return;
    }

    const dme = DeviceMotionEvent as DeviceMotionEventWithPermission;
    if (typeof dme.requestPermission !== "function") {
      window.addEventListener("devicemotion", handleMotion);
      listeningRef.current = true;
      return;
    }

    // Call requestPermission synchronously within the click gesture for iOS Safari
    let permissionPromise: Promise<"granted" | "denied">;
    try {
      permissionPromise = dme.requestPermission();
    } catch {
      return;
    }

    try {
      const state = await permissionPromise;
      if (state === "granted" && !listeningRef.current) {
        window.addEventListener("devicemotion", handleMotion);
        listeningRef.current = true;
      }
    } catch {
      // Permission dismissed or denied
    }
  }, [handleMotion]);

  return enableMotion;
}
