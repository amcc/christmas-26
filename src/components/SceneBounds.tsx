import { CuboidCollider } from "@react-three/rapier";
import { FLOOR_Y } from "../snowConfig";

interface WallConfig {
  name: string;
  position: [number, number, number];
  args: [number, number, number];
}

const WALLS: WallConfig[] = [
  { name: "left", position: [-16, 4, 0], args: [1, 20, 14] },
  { name: "right", position: [16, 4, 0], args: [1, 20, 14] },
  { name: "back", position: [0, 4, -12], args: [18, 20, 1] },
  { name: "front", position: [0, 4, 12], args: [18, 20, 1] },
];

export function SceneBounds() {
  return (
    <>
      {/* Soft floor collider flush with ContactShadows at y = FLOOR_Y */}
      <CuboidCollider
        position={[0, FLOOR_Y - 5, 0]}
        args={[60, 5, 60]}
        friction={13.0}
        restitution={0.0}
      />

      {/* Wide invisible perimeter walls so pushed snow stays within view */}
      {WALLS.map((wall) => (
        <CuboidCollider
          key={wall.name}
          position={wall.position}
          args={wall.args}
          friction={0.5}
        />
      ))}
    </>
  );
}
