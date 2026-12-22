export const FLOOR_Y = -6;
export const CLOUD_Y = 10.4;
export const SKY_CLOUD_SEGMENTS = 70; // 40 upper crown + 30 lower billowing underbelly
export const MAX_FLAKES = 1000;
export const CLICK_SPAWN_BATCH = 4;
export const SPAWN_INTERVAL_MS = 500;
export const IS_COARSE_POINTER =
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches;
export const CLOUD_TEXTURE_URL =
  "https://rawcdn.githack.com/pmndrs/drei-assets/9225a9f1fbd449d9411125c2f419b843d0308c9f/cloud.png";
export const DEFAULT_NAME = "everybody!";
export const BACKGROUND_LINES = ["Merry", "Christmas"];

export function isDebugEnabled(search = window.location.search): boolean {
  return new URLSearchParams(search).get("debug") === "1";
}

export function getNameFromUrl(search = window.location.search): string {
  const raw = new URLSearchParams(search).get("name")?.trim();
  return raw ? raw.slice(0, 24) : DEFAULT_NAME;
}

export interface FlakeData {
  id: number;
  spawnPos: [number, number, number];
  initialVelocity: [number, number, number];
  radius: number;
  scale: [number, number];
  uvTransform: [number, number, number, number];
  baseAngle: number;
  spinRate: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  color: string;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateFlakes(): FlakeData[] {
  const rand = seededRandom(2026);
  const items: FlakeData[] = [];

  for (let i = 0; i < MAX_FLAKES; i++) {
    // Elliptical footprint matching the overhead cloud shape
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand());
    const radius = 0.26 + rand() * 0.26;
    const variant = Math.floor(rand() * 4);
    const col = variant % 2;
    const row = Math.floor(variant / 2);
    const flipX = rand() > 0.5;
    const flipY = rand() > 0.5;
    const uvTransform: [number, number, number, number] = [
      col * 0.5 + (flipX ? 0.49 : 0.01),
      row * 0.5 + (flipY ? 0.49 : 0.01),
      flipX ? -0.48 : 0.48,
      flipY ? -0.48 : 0.48,
    ];

    items.push({
      id: i,
      spawnPos: [
        Math.cos(angle) * dist * 6.2,
        CLOUD_Y - 0.8 + rand() * 1.0,
        Math.sin(angle) * dist * 2.6,
      ],
      initialVelocity: [
        (rand() - 0.5) * 0.8,
        -(2.4 + rand() * 0.8),
        (rand() - 0.5) * 0.6,
      ],
      radius,
      scale: [radius * (2.6 + rand() * 0.75), radius * (2.4 + rand() * 0.75)],
      uvTransform,
      baseAngle: rand() * Math.PI * 2,
      spinRate: (rand() - 0.5) * 0.35,
      swayAmp: 3.2 + rand() * 2.6,
      swayFreq: 1.3 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      color: rand() > 0.22 ? "#ffffff" : "#f1f5fb",
    });
  }

  return items;
}
