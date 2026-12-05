"use client";

import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

/*
 * Procedural street cars: script-authored geometry with clearcoat paint,
 * tinted glass, tyres and light clusters. Illustrative context for the hero,
 * not manufacturer-accurate models.
 */

interface CarProps {
  position: [number, number, number];
  rotationY: number;
  paint: string;
  shadows: boolean;
}

function Car({ position, rotationY, paint, shadows }: CarProps) {
  const paintMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: paint,
        metalness: 0.5,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.15,
      }),
    [paint],
  );
  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#0d1418",
        metalness: 0.35,
        roughness: 0.05,
        envMapIntensity: 1.6,
      }),
    [],
  );
  const tireMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.9 }),
    [],
  );
  const hubMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#9ba1a6", metalness: 0.9, roughness: 0.3 }),
    [],
  );
  const headMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#fff6e0", emissive: "#ffe9b8", emissiveIntensity: 1.4 }),
    [],
  );
  const tailMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#5c0d0d", emissive: "#ff2a1a", emissiveIntensity: 1.1 }),
    [],
  );
  const trimMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#15161a", roughness: 0.55, metalness: 0.2 }),
    [],
  );
  const plateMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#e8e6df", roughness: 0.4 }),
    [],
  );

  const wheel = (x: number, z: number) => (
    <group key={`${x}-${z}`} position={[x, 0.34, z]}>
      <mesh material={tireMat} rotation={[Math.PI / 2, 0, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.34, 0.34, 0.26, 20]} />
      </mesh>
      <mesh material={hubMat} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.28, 16]} />
      </mesh>
    </group>
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Lower body */}
      <RoundedBox
        args={[4.35, 0.62, 1.86]}
        radius={0.18}
        smoothness={3}
        position={[0, 0.62, 0]}
        material={paintMat}
        castShadow={shadows}
        receiveShadow
      />
      {/* Glass cabin */}
      <RoundedBox
        args={[2.15, 0.54, 1.6]}
        radius={0.16}
        smoothness={3}
        position={[-0.18, 1.14, 0]}
        material={glassMat}
        castShadow={shadows}
      />
      {/* Roof */}
      <RoundedBox
        args={[1.7, 0.09, 1.46]}
        radius={0.04}
        smoothness={2}
        position={[-0.22, 1.44, 0]}
        material={paintMat}
        castShadow={shadows}
      />
      {wheel(1.42, 0.86)}
      {wheel(1.42, -0.86)}
      {wheel(-1.42, 0.86)}
      {wheel(-1.42, -0.86)}
      {/* Mirrors */}
      {[0.95, -0.95].map((z) => (
        <mesh key={`m${z}`} material={paintMat} position={[0.78, 1.1, z]} castShadow={shadows}>
          <boxGeometry args={[0.17, 0.1, 0.2]} />
        </mesh>
      ))}
      {/* Bumpers + rocker skirt */}
      {[2.19, -2.19].map((x) => (
        <mesh key={`b${x}`} material={trimMat} position={[x, 0.5, 0]}>
          <boxGeometry args={[0.09, 0.28, 1.8]} />
        </mesh>
      ))}
      <mesh material={trimMat} position={[0, 0.37, 0]}>
        <boxGeometry args={[4.12, 0.14, 1.8]} />
      </mesh>
      {/* Plates */}
      {[2.25, -2.25].map((x) => (
        <mesh key={`p${x}`} material={plateMat} position={[x, 0.55, 0]}>
          <boxGeometry args={[0.02, 0.12, 0.4]} />
        </mesh>
      ))}
      {[0.55, -0.55].map((z) => (
        <mesh key={`h${z}`} material={headMat} position={[2.17, 0.68, z]}>
          <boxGeometry args={[0.06, 0.13, 0.32]} />
        </mesh>
      ))}
      {[0.55, -0.55].map((z) => (
        <mesh key={`t${z}`} material={tailMat} position={[-2.17, 0.7, z]}>
          <boxGeometry args={[0.06, 0.12, 0.3]} />
        </mesh>
      ))}
    </group>
  );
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
