import {
  type MutableRefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Physics, type RapierRigidBody } from "@react-three/rapier";
import {
  CLICK_SPAWN_BATCH,
  type FlakeData,
  generateFlakes,
  MAX_FLAKES,
  SPAWN_INTERVAL_MS,
} from "../snowConfig";
import { GlassWord } from "./GlassWord";
import { Pointer } from "./Pointer";
import { SceneBounds } from "./SceneBounds";
import { SkyEmitterCloud } from "./SkyEmitterCloud";
import { SnowPuffBody } from "./SnowPuffBody";
import { SnowPuffs } from "./SnowPuffs";

function applyGustToAll(
  bodies: Map<number, RapierRigidBody>,
  awakeIds: Set<number>,
) {
  bodies.forEach((body, id) => {
    try {
      const mass = body.mass();
      body.wakeUp();
      awakeIds.add(id);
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

function recycleFlake(
  body: RapierRigidBody,
  flake: FlakeData,
  awakeIds: Set<number>,
) {
  try {
    body.setTranslation(
      { x: flake.spawnPos[0], y: flake.spawnPos[1], z: flake.spawnPos[2] },
      true,
    );
    body.setLinvel(
      {
        x: flake.initialVelocity[0],
        y: flake.initialVelocity[1],
        z: flake.initialVelocity[2],
      },
      true,
    );
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    body.wakeUp();
    awakeIds.add(flake.id);
  } catch {
    // Ignore if body was unmounted during transition
  }
}

interface SnowSceneProps {
  name: string;
  gustRef?: MutableRefObject<(() => void) | null>;
}

export function SnowScene({ name, gustRef }: SnowSceneProps) {
  const flakes = useMemo(generateFlakes, []);
  const [spawnedCount, setSpawnedCount] = useState(0);
  const spawnedCountRef = useRef(0);
  const recycleCursorRef = useRef(0);
  const bodiesRef = useRef<Map<number, RapierRigidBody>>(new Map());
  const awakeIdsRef = useRef<Set<number>>(new Set());

  const spawnOrRecycle = useCallback(
    (count: number) => {
      let remaining = count;

      if (spawnedCountRef.current < MAX_FLAKES) {
        const nextCount = Math.min(MAX_FLAKES, spawnedCountRef.current + remaining);
        remaining -= nextCount - spawnedCountRef.current;
        spawnedCountRef.current = nextCount;
        setSpawnedCount(nextCount);
      }

      // Once at capacity, recycle oldest flakes back into the cloud (no new bodies/renders)
      for (let i = 0; i < remaining; i++) {
        const id = recycleCursorRef.current;
        recycleCursorRef.current = (id + 1) % MAX_FLAKES;
        const body = bodiesRef.current.get(id);
        if (body) recycleFlake(body, flakes[id], awakeIdsRef.current);
      }
    },
    [flakes],
  );

  const spawnBatch = useCallback(() => {
    spawnOrRecycle(CLICK_SPAWN_BATCH);
  }, [spawnOrRecycle]);

  const triggerGust = useCallback(() => {
    applyGustToAll(bodiesRef.current, awakeIdsRef.current);
  }, []);

  useEffect(() => {
    if (!gustRef) return;
    gustRef.current = triggerGust;
    return () => {
      gustRef.current = null;
    };
  }, [gustRef, triggerGust]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      spawnOrRecycle(1);
    }, SPAWN_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [spawnOrRecycle]);

  // Press Space for a mass-normalized gust upward across all snow puffs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      e.preventDefault();
      triggerGust();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerGust]);

  const visibleFlakes = flakes.slice(0, spawnedCount);

  return (
    <>
      <SkyEmitterCloud onClick={spawnBatch} />
      <SnowPuffs
        flakes={flakes}
        spawnedCount={spawnedCount}
        bodiesRef={bodiesRef}
        awakeIdsRef={awakeIdsRef}
      />

      <Physics gravity={[0, -4.5, 0]}>
        <Pointer />
        <SceneBounds />
        <GlassWord name={name} />
        {visibleFlakes.map((flake) => (
          <SnowPuffBody
            key={flake.id}
            data={flake}
            bodiesRef={bodiesRef}
            awakeIdsRef={awakeIdsRef}
          />
        ))}
      </Physics>
    </>
  );
}
