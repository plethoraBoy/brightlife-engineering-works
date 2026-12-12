"use client";

import { SCULTA_COMPONENTS, useScultaComponent } from "./scultaComponents";

/*
 * Renders a Sculta-engineered component GLB at a position/rotation,
 * scaled from millimetres to metres, with an optional emissive accent for
 * the active state. Illustrative engineering geometry — not
 * manufacturer-exact.
 */

interface ScultaMeshProps {
  component: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  shadows?: boolean;
  active?: boolean;
  emissiveColor?: string;
  emissiveIntensity?: number;
}

export function ScultaMesh({
  component,
  position,
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  shadows = true,
  active = false,
  emissiveColor,
  emissiveIntensity = 1.0,
}: ScultaMeshProps) {
  const comp = SCULTA_COMPONENTS[component];

  const { model } = useScultaComponent(component, shadows);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {!comp ? null : <primitive object={model} />}
      {active && emissiveColor && comp && (
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[0.06, 0.06, 0.06]} />
          <meshStandardMaterial
            color={emissiveColor}
            emissive={emissiveColor}
            emissiveIntensity={emissiveIntensity}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
