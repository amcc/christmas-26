import { useEffect, useMemo } from "react";
import * as THREE from "three";

interface BackdropSphereProps {
  color?: string;
  roughness?: number;
}

export function BackdropSphere({
  color = "#999",
  roughness = 0.7,
}: BackdropSphereProps) {
  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      side: THREE.BackSide,
    });

    // Invert IBL sample vectors on the concave inner wall so the reflected HDRI
    // stays right-side-up without flipping reflections on other scene objects
    mat.onBeforeCompile = (shader) => {
      const patchedChunk = THREE.ShaderChunk.envmap_physical_pars_fragment
        .replace("envMapRotation * worldNormal", "-(envMapRotation * worldNormal)")
        .replace("envMapRotation * reflectVec", "-(envMapRotation * reflectVec)");

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <envmap_physical_pars_fragment>",
        patchedChunk,
      );
    };

    return mat;
  }, [color, roughness]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh scale={200} material={material}>
      <sphereGeometry />
    </mesh>
  );
}
