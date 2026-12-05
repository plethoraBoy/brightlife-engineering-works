"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { SystemId } from "@/lib/content";
import { clamp, damp, type Quality } from "./sceneState";

/* ------------------------------------------------------------------ */
/*  Exploded part wrapper                                              */
/* ------------------------------------------------------------------ */

function Part({
  children,
  position = [0, 0, 0],
  explode = [0, 0, 0],
  active,
  rotation,
}: {
  children: ReactNode;
  position?: [number, number, number];
  explode?: [number, number, number];
  active: boolean;
  rotation?: [number, number, number];
}) {
  const group = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    if (!group.current) return;
    const k = 4.5;
    group.current.position.x = damp(group.current.position.x, position[0] + (active ? explode[0] : 0), k, dt);
    group.current.position.y = damp(group.current.position.y, position[1] + (active ? explode[1] : 0), k, dt);
    group.current.position.z = damp(group.current.position.z, position[2] + (active ? explode[2] : 0), k, dt);
  });
  return (
    <group ref={group} position={position} rotation={rotation}>
      {children}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Material shorthands via JSX                                       */
/* ------------------------------------------------------------------ */

const metal = { color: "#b9b6ac", metalness: 0.55, roughness: 0.42 } as const;
const steel = { color: "#6e726d", metalness: 0.5, roughness: 0.5 } as const;
const cream = { color: "#e7e2d7", metalness: 0.1, roughness: 0.7 } as const;

/* ------------------------------------------------------------------ */
/*  01 — Distribution board                                           */
/* ------------------------------------------------------------------ */

function DistributionBoard({ exploded }: { exploded: boolean }) {
  return (
    <group position={[0, 0.88, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.15, 1.55, 0.3]} />
        <meshStandardMaterial {...cream} />
      </mesh>

      <Part active={exploded} explode={[0, 0, 0.95]} position={[0, 0, 0.17]}>
        <mesh castShadow>
          <boxGeometry args={[1.1, 1.5, 0.045]} />
          <meshStandardMaterial color="#d7d2c6" metalness={0.3} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.5, 0.03]}>
          <boxGeometry args={[0.35, 0.16, 0.012]} />
          <meshStandardMaterial color="#333733" roughness={0.4} />
        </mesh>
        <mesh position={[0.4, 0.52, 0.035]}>
          <boxGeometry args={[0.045, 0.045, 0.02]} />
          <meshStandardMaterial color="#a64e2e" emissive="#a64e2e" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0.36, -0.25, 0.045]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.018, 0.018, 0.12, 8]} />
          <meshStandardMaterial color="#8d918a" metalness={0.7} roughness={0.3} />
        </mesh>
      </Part>

      {[0.42, 0.08, -0.26].map((y, row) => (
        <group key={y} position={[0, y, 0.11]}>
          <mesh position={[0, 0.02, -0.02]}>
            <boxGeometry args={[0.92, 0.03, 0.02]} />
            <meshStandardMaterial color="#c6a365" metalness={0.8} roughness={0.3} />
          </mesh>
          {Array.from({ length: row === 0 ? 4 : 7 }, (_, i) => {
            const width = 0.1;
            const total = (row === 0 ? 4 : 7) * (width + 0.02) - 0.02;
            return (
              <group key={i} position={[-total / 2 + width / 2 + i * (width + 0.02), 0, 0]}>
                <mesh>
                  <boxGeometry args={[width, 0.19, 0.11]} />
                  <meshStandardMaterial color="#3a3e3a" roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.045, 0.06]}>
                  <boxGeometry args={[0.028, 0.06, 0.025]} />
                  <meshStandardMaterial color="#d7d2c6" roughness={0.4} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      <mesh position={[0, 0.66, 0.13]}>
        <boxGeometry args={[0.34, 0.12, 0.02]} />
        <meshStandardMaterial color="#20262a" emissive="#5e8a90" emissiveIntensity={0.6} />
      </mesh>

      <Part active={exploded} explode={[-0.55, 0, -0.5]} position={[0, 0, -0.02]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.9, 0.03, 0.025]} />
          <meshStandardMaterial color="#c09a5c" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.9, 0.03, 0.025]} />
          <meshStandardMaterial color="#c09a5c" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.4, 0]}>
          <boxGeometry args={[0.9, 0.03, 0.025]} />
          <meshStandardMaterial color="#c09a5c" metalness={0.85} roughness={0.25} />
        </mesh>
      </Part>

      {[-0.35, -0.12, 0.12, 0.35].map((x) => (
        <mesh key={x} position={[x, -0.82, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.12, 10]} />
          <meshStandardMaterial color="#5b5f59" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  02 — Surveillance camera                                          */
/* ------------------------------------------------------------------ */

function SurveillanceCamera({ exploded }: { exploded: boolean }) {
  return (
    <group position={[0, 0, 0]}>
      <Part active={exploded} explode={[0, -0.25, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.2, 0.06, 24]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, 0.9, 12]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        <mesh position={[0, 1.38, 0]}>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0, 0.2, 0]} position={[0, 1.45, 0.08]}>
        <mesh position={[0, 0, 0.18]} castShadow>
          <boxGeometry args={[0.5, 0.08, 0.16]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        <mesh position={[0, 0, 0.48]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.15, 0.13, 0.52, 24]} />
          <meshStandardMaterial color="#e1e1da" metalness={0.2} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.13, 0.48]} castShadow>
          <boxGeometry args={[0.3, 0.035, 0.5]} />
          <meshStandardMaterial color="#d3d3cc" metalness={0.2} roughness={0.5} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0, 0.2, 0.85]} position={[0, 1.45, 0.74]}>
        <mesh rotation={[Math.PI / 2, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.125, 0.125, 0.16, 24]} />
          <meshStandardMaterial color="#262b2b" metalness={0.5} roughness={0.25} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, Math.PI / 2]} position={[0, -0.09, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.03, 24]} />
          <meshStandardMaterial color="#688a94" metalness={0.6} roughness={0.08} />
        </mesh>
        {[0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.07, -0.09, Math.sin(a) * 0.07]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshStandardMaterial color="#d7dcd6" emissive="#d7dcd6" emissiveIntensity={0.5} />
          </mesh>
        ))}
      </Part>

      <mesh position={[0, 0.72, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.1, 1.6, 32, 1, true]} />
        <meshBasicMaterial color="#3e6e63" transparent opacity={0.08} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  03 — Network rack                                                 */
/* ------------------------------------------------------------------ */

function RackUnit({
  y,
  ports,
  active,
}: {
  y: number;
  ports: number;
  active: boolean;
}) {
  return (
    <group position={[0, y, 0.05]}>
      <mesh>
        <boxGeometry args={[0.78, 0.13, 0.16]} />
        <meshStandardMaterial color="#3c413d" metalness={0.4} roughness={0.5} />
      </mesh>
      {Array.from({ length: ports }, (_, i) => (
        <mesh key={i} position={[-0.3 + i * (0.6 / (ports - 1)), 0, 0.085]}>
          <boxGeometry args={[0.028, 0.03, 0.012]} />
          <meshStandardMaterial
            color={i % 4 === 0 ? "#9ac7a2" : "#c8c3b5"}
            emissive={i % 4 === 0 ? "#9ac7a2" : "#000000"}
            emissiveIntensity={active ? 0.8 : 0.15}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

function NetworkRack({ exploded }: { exploded: boolean }) {
  const cables = useMemo(() => {
    const curves: THREE.CatmullRomCurve3[] = [];
    for (let i = 0; i < 5; i += 1) {
      curves.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.3 + i * 0.12, 0.45, 0.14),
          new THREE.Vector3(-0.32 + i * 0.12, 0.55, 0.24),
          new THREE.Vector3(-0.38, 0.7, 0.18),
          new THREE.Vector3(-0.42, 0.92 - i * 0.14, 0.1),
        ]),
      );
    }
    return curves;
  }, []);

  return (
    <group position={[0, 1.0, 0]}>
      {[
        [-0.41, 0.34],
        [0.41, 0.34],
        [-0.41, -0.34],
        [0.41, -0.34],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0, z]} castShadow>
          <boxGeometry args={[0.05, 2.0, 0.05]} />
          <meshStandardMaterial color="#2f3531" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.86, 0.05, 0.72]} />
        <meshStandardMaterial color="#3b413c" metalness={0.5} roughness={0.45} />
      </mesh>
      <mesh position={[0, -1.0, 0]}>
        <boxGeometry args={[0.86, 0.05, 0.72]} />
        <meshStandardMaterial color="#3b413c" metalness={0.5} roughness={0.45} />
      </mesh>

      <RackUnit y={0.76} ports={12} active={exploded} />
      <RackUnit y={0.58} ports={12} active={exploded} />
      <RackUnit y={0.36} ports={8} active={exploded} />
      <RackUnit y={0.18} ports={8} active={exploded} />

      <mesh position={[0, -0.24, 0.02]} castShadow>
        <boxGeometry args={[0.78, 0.32, 0.62]} />
        <meshStandardMaterial color="#4b514c" metalness={0.4} roughness={0.5} />
      </mesh>
      {[-0.24, -0.08, 0.08, 0.24].map((x) => (
        <mesh key={x} position={[x, -0.24, 0.34]}>
          <boxGeometry args={[0.12, 0.24, 0.02]} />
          <meshStandardMaterial color="#2c312d" roughness={0.4} />
        </mesh>
      ))}

      {cables.map((curve, i) => (
        <mesh key={i} geometry={new THREE.TubeGeometry(curve, 20, 0.012, 6, false)}>
          <meshStandardMaterial color="#5a7f9c" roughness={0.6} />
        </mesh>
      ))}

      <Part active={exploded} explode={[0, 0, 0.85]}>
        <mesh position={[0, 0, 0.4]}>
          <boxGeometry args={[0.8, 1.9, 0.025]} />
          <meshStandardMaterial
            color="#aebfbe"
            transparent
            opacity={0.2}
            metalness={0.2}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0.7, 0, -0.2]}>
        <mesh position={[0.43, 0, 0]}>
          <boxGeometry args={[0.025, 1.86, 0.64]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      </Part>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  04 — Sprinkler assembly                                           */
/* ------------------------------------------------------------------ */

function SprinklerAssembly({ exploded }: { exploded: boolean }) {
  return (
    <group>
      <Part active={exploded} explode={[0, 0.55, 0]} position={[0, 2.1, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.1, 0.14, 1.3]} />
          <meshStandardMaterial color="#ded9ce" roughness={0.9} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0, 0.18, 0]} position={[0, 1.9, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 1.8, 16]} />
          <meshStandardMaterial color="#a24b36" metalness={0.35} roughness={0.45} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0, -0.35, 0]} position={[0, 1.62, 0.1]}>
        <mesh>
          <cylinderGeometry args={[0.018, 0.018, 0.42, 10]} />
          <meshStandardMaterial color="#9c5a45" metalness={0.4} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.24, 0]}>
          <cylinderGeometry args={[0.055, 0.045, 0.06, 14]} />
          <meshStandardMaterial color="#b8a486" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.29, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.018, 16]} />
          <meshStandardMaterial color="#9c9b91" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.21, 0]}>
          <sphereGeometry args={[0.022, 12, 12]} />
          <meshStandardMaterial color="#cf7a45" emissive="#cf7a45" emissiveIntensity={0.35} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0.25, 0.32, 0]} position={[0.62, 2.0, -0.1]}>
        <mesh>
          <cylinderGeometry args={[0.12, 0.12, 0.035, 20]} />
          <meshStandardMaterial color="#f1eee6" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial color="#8fb98f" emissive="#8fb98f" emissiveIntensity={0.5} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[-0.35, -0.1, 0]} position={[-0.72, 1.72, 0.15]}>
        <mesh>
          <cylinderGeometry args={[0.12, 0.14, 0.12, 20]} />
          <meshStandardMaterial color="#a24b36" metalness={0.25} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.07, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.04, 10]} />
          <meshStandardMaterial color="#2f332f" metalness={0.3} roughness={0.5} />
        </mesh>
      </Part>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  05 — Control panel                                                */
/* ------------------------------------------------------------------ */

function ControlPanel({ exploded }: { exploded: boolean }) {
  return (
    <group position={[0, 1.05, 0]}>
      <Part active={exploded} explode={[0, 0, -0.45]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 1.35, 0.14]} />
          <meshStandardMaterial color="#252a27" roughness={0.45} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0, 0, 0.4]} position={[0, 0.12, 0.1]}>
        <mesh>
          <boxGeometry args={[1.02, 0.9, 0.035]} />
          <meshStandardMaterial color="#161c1a" metalness={0.2} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <boxGeometry args={[0.92, 0.8, 0.006]} />
          <meshStandardMaterial color="#2b2e35" emissive="#6f6485" emissiveIntensity={0.55} roughness={0.2} />
        </mesh>
        <mesh position={[-0.18, 0.18, 0.032]}>
          <boxGeometry args={[0.38, 0.03, 0.008]} />
          <meshBasicMaterial color="#d8d2c4" />
        </mesh>
        {[
          [-0.2, 0.02],
          [0.2, 0.02],
          [-0.2, -0.18],
          [0.2, -0.18],
        ].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.032]}>
            <boxGeometry args={[0.3, 0.14, 0.008]} />
            <meshStandardMaterial color="#3d4254" emissive={i === 0 ? "#a99bc1" : "#000000"} emissiveIntensity={0.4} />
          </mesh>
        ))}
      </Part>

      <Part active={exploded} explode={[0.75, -0.1, 0]} position={[0.78, -0.3, 0]}>
        <mesh>
          <boxGeometry args={[0.4, 0.52, 0.18]} />
          <meshStandardMaterial color="#d9d4c8" roughness={0.6} />
        </mesh>
        {[-0.12, 0, 0.12].map((y) => (
          <mesh key={y} position={[0, y, 0.095]}>
            <boxGeometry args={[0.28, 0.05, 0.01]} />
            <meshStandardMaterial color="#8a9a8f" emissive="#8a9a8f" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </Part>

      <Part active={exploded} explode={[0, -0.55, 0.2]} position={[0, -0.55, 0]}>
        <mesh>
          <boxGeometry args={[0.5, 0.12, 0.14]} />
          <meshStandardMaterial color="#4d534e" metalness={0.4} roughness={0.5} />
        </mesh>
        {[-0.15, -0.05, 0.05, 0.15].map((x) => (
          <mesh key={x} position={[x, 0.02, 0.08]}>
            <boxGeometry args={[0.06, 0.04, 0.01]} />
            <meshStandardMaterial color="#b9aec6" emissive="#b9aec6" emissiveIntensity={0.4} />
          </mesh>
        ))}
      </Part>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  06 — Air handling unit                                            */
/* ------------------------------------------------------------------ */

function AirHandlingUnit({ exploded }: { exploded: boolean }) {
  return (
    <group position={[0, 0.55, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.9, 0.9, 1.0]} />
        <meshStandardMaterial color="#b9b8af" metalness={0.35} roughness={0.55} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, 0, 0.51]}>
          <boxGeometry args={[0.04, 0.9, 0.02]} />
          <meshStandardMaterial color="#898880" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.46, 0]}>
        <boxGeometry args={[1.95, 0.05, 1.05]} />
        <meshStandardMaterial color="#9b9a92" metalness={0.4} roughness={0.5} />
      </mesh>

      {[-0.5, 0, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.07, 24]} />
          <meshStandardMaterial color="#6e7473" metalness={0.65} roughness={0.3} />
        </mesh>
      ))}

      <Part active={exploded} explode={[0, 0, 0.9]} position={[0, 0, 0.52]}>
        <mesh>
          <boxGeometry args={[0.9, 0.72, 0.04]} />
          <meshStandardMaterial color="#c5c3ba" metalness={0.35} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.2, 0.025]}>
          <boxGeometry args={[0.5, 0.03, 0.01]} />
          <meshStandardMaterial color="#8b8f89" metalness={0.4} />
        </mesh>
        <mesh position={[0.34, -0.22, 0.03]}>
          <cylinderGeometry args={[0.018, 0.018, 0.1, 8]} />
          <meshStandardMaterial color="#6f736d" metalness={0.6} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0.95, 0, 0]} position={[1.22, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.55, 0.5, 0.55]} />
          <meshStandardMaterial color="#a7aba6" metalness={0.55} roughness={0.42} />
        </mesh>
        <mesh position={[0.27, 0, 0]}>
          <boxGeometry args={[0.04, 0.56, 0.6]} />
          <meshStandardMaterial color="#7d817b" metalness={0.5} roughness={0.45} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[-0.75, 0, -0.35]} position={[-1.0, 0, -0.3]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.6, 12]} />
          <meshStandardMaterial color="#5b7c8c" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.22, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.4, 10]} />
          <meshStandardMaterial color="#b08162" metalness={0.5} roughness={0.4} />
        </mesh>
      </Part>

      <Part active={exploded} explode={[0, -0.45, 0]} position={[0.7, -0.5, 0.2]}>
        <mesh>
          <cylinderGeometry args={[0.03, 0.03, 0.5, 10]} />
          <meshStandardMaterial color="#cfc9bc" roughness={0.6} />
        </mesh>
      </Part>
    </group>
  );
}

function SpecimenModel({ id, exploded }: { id: SystemId; exploded: boolean }) {
  switch (id) {
    case "electrical":
      return <DistributionBoard exploded={exploded} />;
    case "security":
      return <SurveillanceCamera exploded={exploded} />;
    case "network":
      return <NetworkRack exploded={exploded} />;
    case "fire":
      return <SprinklerAssembly exploded={exploded} />;
    case "automation":
      return <ControlPanel exploded={exploded} />;
    case "mep":
      return <AirHandlingUnit exploded={exploded} />;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Camera                                                            */
/* ------------------------------------------------------------------ */

const TARGET_Y: Record<SystemId, number> = {
  electrical: 0.9,
  security: 1.1,
  network: 1.1,
  fire: 1.5,
  automation: 1.05,
  mep: 0.85,
};

export interface SpecimenApi {
  zoom: (factor: number) => void;
  reset: () => void;
}

function SpecimenCamera({
  active,
  reduced,
  autoRotate,
  apiRef,
}: {
  active: SystemId;
  reduced: boolean;
  autoRotate: boolean;
  apiRef?: { current: SpecimenApi | null };
}) {
  const { camera, gl, size } = useThree();
  const mobile = size.width < 700;
  const defaultRadius = mobile ? 5.2 : 4.1;
  const view = useRef({ theta: 0.62, phi: 1.18, radius: defaultRadius });
  const goal = useRef({ theta: 0.62, phi: 1.18, radius: defaultRadius });
  const pan = useRef({ x: 0, y: 0 });
  const drag = useRef<{ on: boolean; mode: "rotate" | "pan"; x: number; y: number }>({
    on: false,
    mode: "rotate",
    x: 0,
    y: 0,
  });
  const last = useRef(0);

  useEffect(() => {
    goal.current = { theta: 0.62, phi: 1.18, radius: defaultRadius };
    pan.current = { x: 0, y: 0 };
    last.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      zoom: (factor: number) => {
        goal.current.radius = clamp(goal.current.radius * factor, 2.2, 9.5);
        last.current = Date.now();
      },
      reset: () => {
        goal.current = { theta: 0.62, phi: 1.18, radius: defaultRadius };
        pan.current = { x: 0, y: 0 };
        last.current = Date.now();
      },
    };
    return () => {
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiRef]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (event: PointerEvent) => {
      drag.current = {
        on: true,
        mode: event.shiftKey || (event.buttons & 2) !== 0 ? "pan" : "rotate",
        x: event.clientX,
        y: event.clientY,
      };
      last.current = Date.now();
    };
    const move = (event: PointerEvent) => {
      if (!drag.current.on) return;
      const dx = event.clientX - drag.current.x;
      const dy = event.clientY - drag.current.y;
      if (drag.current.mode === "pan") {
        pan.current.x = clamp(pan.current.x + dx * 0.004, -1.4, 1.4);
        pan.current.y = clamp(pan.current.y - dy * 0.004, -1.1, 1.4);
        drag.current.x = event.clientX;
        drag.current.y = event.clientY;
        last.current = Date.now();
        return;
      }
      if (event.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx) * 1.5) {
        drag.current.x = event.clientX;
        drag.current.y = event.clientY;
        return;
      }
      goal.current.theta -= dx * 0.008;
      goal.current.phi = clamp(goal.current.phi - dy * 0.005, 0.75, 1.42);
      drag.current.x = event.clientX;
      drag.current.y = event.clientY;
      last.current = Date.now();
    };
    const up = () => {
      drag.current.on = false;
      last.current = Date.now();
    };
    const wheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      goal.current.radius = clamp(goal.current.radius * (1 + event.deltaY * 0.0015), 2.2, 9.5);
      last.current = Date.now();
    };
    const context = (event: Event) => event.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", context);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", context);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [gl]);

  useFrame((_, dt) => {
    if (autoRotate && !reduced && !drag.current.on && Date.now() - last.current > 4200) {
      goal.current.theta += dt * 0.16;
    }
    const cur = view.current;
    cur.theta = damp(cur.theta, goal.current.theta, 5, dt);
    cur.phi = damp(cur.phi, goal.current.phi, 5, dt);
    cur.radius = damp(cur.radius, goal.current.radius, 5, dt);
    const ty = TARGET_Y[active];
    const sinPhi = Math.sin(cur.phi);
    camera.position.set(
      pan.current.x + cur.radius * sinPhi * Math.sin(cur.theta),
      ty + pan.current.y + cur.radius * Math.cos(cur.phi),
      cur.radius * sinPhi * Math.cos(cur.theta),
    );
    camera.lookAt(pan.current.x, ty + pan.current.y, 0);
  });

  return null;
}

/* ------------------------------------------------------------------ */
/*  Stage                                                             */
/* ------------------------------------------------------------------ */

function Stage({
  active,
  exploded,
  reduced,
  quality,
  autoRotate,
  apiRef,
}: {
  active: SystemId;
  exploded: boolean;
  reduced: boolean;
  quality: Quality;
  autoRotate: boolean;
  apiRef?: { current: SpecimenApi | null };
}) {
  return (
    <>
      <fog attach="fog" args={["#f2efe8", 12, 28]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#eef3f2", "#c9bea9", 0.7]} />
      <directionalLight
        position={[4, 7, 5]}
        intensity={2.2}
        color="#fff3df"
        castShadow={quality === "high"}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={5}
        shadow-camera-bottom={-2}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-5, 4, -4]} intensity={0.5} color="#bcd0d6" />

      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.2} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} color="#fff6e8" />
        <Lightformer intensity={1} position={[-6, 3, 4]} rotation-y={Math.PI / 3} scale={[6, 6, 1]} color="#dfeaf1" />
      </Environment>

      {/* pedestal */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <cylinderGeometry args={[2.15, 2.25, 0.1, 64]} />
        <meshStandardMaterial color="#ddd7ca" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.7, 1.72, 64]} />
        <meshBasicMaterial color="#a64e2e" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[18, 48]} />
        <meshStandardMaterial color="#ece8de" roughness={1} />
      </mesh>

      <SpecimenModel id={active} exploded={exploded} />
      <SpecimenCamera active={active} reduced={reduced} autoRotate={autoRotate} apiRef={apiRef} />
    </>
  );
}

interface SpecimenSceneProps {
  active: SystemId;
  exploded: boolean;
  reduced: boolean;
  quality: Quality;
  paused: boolean;
  autoRotate?: boolean;
  apiRef?: { current: SpecimenApi | null };
  onReady: () => void;
}

export default function SpecimenScene({
  active,
  exploded,
  reduced,
  quality,
  paused,
  autoRotate = true,
  apiRef,
  onReady,
}: SpecimenSceneProps) {
  useEffect(() => {
    const timer = window.setTimeout(onReady, 60);
    return () => window.clearTimeout(timer);
  }, [onReady]);

  return (
    <Canvas
      shadows={quality === "high"}
      dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 38, near: 0.1, far: 40, position: [2.4, 2.4, 3.4] }}
      frameloop={paused ? "never" : "always"}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.shadowMap.type = THREE.PCFShadowMap;
        const el = gl.domElement;
        el.style.touchAction = "pan-y";
        el.tabIndex = 0;
        el.setAttribute("role", "img");
        el.setAttribute("aria-label", "Interactive 3D specimen. Drag to rotate, shift-drag to pan, control plus scroll to zoom.");
      }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Stage active={active} exploded={exploded} reduced={reduced} quality={quality} autoRotate={autoRotate} apiRef={apiRef} />
    </Canvas>
  );
}
