import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Physics, type RapierRigidBody } from "@react-three/rapier";
import {
  CLICK_SPAWN_BATCH,
  generateFlakes,
  getNameFromUrl,
  MAX_FLAKES,
  SPAWN_INTERVAL_MS,
} from "../snowConfig";
import { GlassWord } from "./GlassWord";
import { Pointer } from "./Pointer";
import { SceneBounds } from "./SceneBounds";
import { SkyEmitterCloud } from "./SkyEmitterCloud";
import { SnowPuffBody } from "./SnowPuffBody";
import { SnowPuffs } from "./SnowPuffs";

function applyGustToAll(bodies: Map<number, RapierRigidBody>) {
  bodies.forEach((body) => {
    try {
      const mass = body.mass();
      body.wakeUp();
      body.applyImpulse(
        {
          x: (Math.random() - 0.5) * 4.5 * mass,
          y: (5.5 + Math.random() * 6.5) * mass,
          z: (Math.random() - 0.5) * 3.5 * mass,
        },
        true,
      );
    } catch {
      // Ignore if body was unmounted during transition
    }
  });
}

export function SnowScene() {
  const flakes = useMemo(generateFlakes, []);
  const name = useMemo(() => getNameFromUrl(), []);
  const [spawnedCount, setSpawnedCount] = useState(0);
  const bodiesRef = useRef<Map<number, RapierRigidBody>>(new Map());
  const atCapacity = spawnedCount >= MAX_FLAKES;

  const spawnBatch = useCallback(() => {
    setSpawnedCount((prev) => Math.min(MAX_FLAKES, prev + CLICK_SPAWN_BATCH));
  }, []);

  useEffect(() => {
    if (atCapacity) return;
    const id = window.setInterval(() => {
      setSpawnedCount((prev) => Math.min(MAX_FLAKES, prev + 1));
    }, SPAWN_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [atCapacity]);

  // Press Space for a mass-normalized gust upward across all snow puffs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      e.preventDefault();
      applyGustToAll(bodiesRef.current);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleFlakes = flakes.slice(0, spawnedCount);

  return (
    <>
      <SkyEmitterCloud onClick={spawnBatch} />
      <SnowPuffs
        flakes={flakes}
        spawnedCount={spawnedCount}
        bodiesRef={bodiesRef}
      />

      <Physics gravity={[0, -4.5, 0]}>
        <Pointer />
        <SceneBounds />
        <GlassWord name={name} />
        {visibleFlakes.map((flake) => (
          <SnowPuffBody key={flake.id} data={flake} bodiesRef={bodiesRef} />
        ))}
      </Physics>
    </>
  );
}
