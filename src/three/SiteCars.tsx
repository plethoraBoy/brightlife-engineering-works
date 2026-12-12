"use client";

import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";

/*
 * Street cars from sculta/car.sculta (82 KB GLB, 8 PBR materials).
 * Illustrative script-authored geometry, not manufacturer-accurate models.
 */

interface CarProps {
  position: [number, number, number];
  rotationY: number;
  paint: string;
  shadows: boolean;
}

function Car({ position, rotationY, paint, shadows }: CarProps) {
  const gltf = useLoader(GLTFLoader, "/3d/car_sculta.glb");
  const model = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = shadows;
      obj.receiveShadow = shadows;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = mats.map((m) => {
        if (m.name === "paint") {
          return new THREE.MeshPhysicalMaterial({
            color: paint,
            metalness: 0.6,
            roughness: 0.27,
            clearcoat: 1,
            clearcoatRoughness: 0.06,
            envMapIntensity: 1.15,
          });
        }
        const c = m.clone() as THREE.MeshStandardMaterial;
        c.envMapIntensity = m.name === "glass" ? 1.6 : 0.7;
        return c;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    });
    return root;
  }, [gltf, paint, shadows]);

  return <primitive object={model} position={position} rotation={[0, rotationY, 0]} />;
}

const CARS: { position: [number, number, number]; rotationY: number; paint: string }[] = [
  { position: [-6.6, 0, 12.9], rotationY: 0.04, paint: "#c9ced3" },
  { position: [0.6, 0, 13.3], rotationY: Math.PI - 0.03, paint: "#f1efe9" },
  { position: [7.0, 0, 12.6], rotationY: 0.06, paint: "#6e1c22" },
];

export function SiteCars({ shadows }: { shadows: boolean }) {
  return (
    <group>
      {CARS.map((car, i) => (
        <Car key={i} {...car} shadows={shadows} />
      ))}
    </group>
  );
}
