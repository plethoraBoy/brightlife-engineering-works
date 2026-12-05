"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Instance, Instances } from "@react-three/drei";
import * as THREE from "three";
import { systems, type SystemId } from "@/lib/content";
import { damp, sceneState, smoothstep } from "./sceneState";

export const FLOOR_HEIGHT = 3.2;
export const FLOOR_COUNT = 6;
export const BUILDING_WIDTH = 16;
export const BUILDING_DEPTH = 11;

const COLORS = {
  concrete: "#d8d3c7",
  slab: "#e7e2d7",
  slabEdge: "#cbc4b6",
  core: "#c7c1b4",
  steel: "#3f423f",
  steelLight: "#6c706b",
  glass: "#cdd9da",
  interior: "#f0ede6",
  wood: "#b28a5a",
  accent: "#a64e2e",
  leaf: "#7d8d70",
  leafDark: "#63735a",
  trunk: "#7b6650",
  ground: "#ece8de",
  dark: "#2f332f",
};

export type SelectHandler = (id: SystemId) => void;

export type BuildingMode =
  | "complete"
  | "architectural"
  | "structural"
  | "electrical"
  | "security"
  | "network"
  | "fire"
  | "automation"
  | "mep"
  | "underground"
  | "wireframe"
  | "transparent"
  | "xray"
  | "cutaway"
  | "exploded";

const MODE_SYSTEM: Partial<Record<BuildingMode, SystemId>> = {
  electrical: "electrical",
  security: "security",
  network: "network",
  fire: "fire",
  automation: "automation",
  mep: "mep",
  underground: "mep",
};

/** Conceptual connection routes shown when a system is isolated (illustrative). */
const TRACES: Record<SystemId, [number, number, number][]> = {
  electrical: [
    [-6.5, 0.8, -3],
    [-6.5, 3.2, -3],
    [-4.5, 3.4, -0.5],
    [-1, 6.6, 1.5],
    [2, 9.8, 2],
  ],
  security: [
    [7.2, 4.6, 5],
    [5.4, 2.2, -1],
    [5.4, 1.7, -2.9],
    [3.2, 2.1, -2.8],
  ],
  network: [
    [5.4, 1.9, -2.9],
    [2.5, 3.1, -2],
    [-1, 3.1, 0.5],
    [-3.5, 1.4, 2.5],
  ],
  fire: [
    [0, 9.6, 1.2],
    [0, 7.2, 3],
    [1.5, 4.2, 3.4],
    [1.2, 2.2, 3.8],
  ],
  automation: [
    [-2.9, 7.4, 0.5],
    [0.5, 5.2, 2.5],
    [1.2, 4.4, 3.8],
    [3, 5.4, 2.5],
  ],
  mep: [
    [5.1, 20.4, 2.7],
    [5.9, 16, -3.5],
    [5.9, 9, -3.5],
    [3, 6.8, -1],
  ],
};

function TraceSegment({
  a,
  b,
  color,
}: {
  a: [number, number, number];
  b: [number, number, number];
  color: string;
}) {
  const { mid, len, quat } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid: va.clone().add(vb).multiplyScalar(0.5), len, quat };
  }, [a, b]);
  return (
    <group position={mid} quaternion={quat}>
      <mesh>
        <cylinderGeometry args={[0.045, 0.045, len, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
      </mesh>
    </group>
  );
}

function TracePath({ systemId }: { systemId: SystemId }) {
  const points = TRACES[systemId];
  const color = systemColor[systemId];
  return (
    <group>
      {points.slice(0, -1).map((point, i) => (
        <TraceSegment key={i} a={point} b={points[i + 1]} color={color} />
      ))}
      {points.map((point, i) => (
        <mesh key={`j${i}`} position={point}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const systemColor = Object.fromEntries(systems.map((s) => [s.id, s.color])) as Record<
  SystemId,
  string
>;

/* ------------------------------------------------------------------ */
/*  Structural floor                                                   */
/* ------------------------------------------------------------------ */

interface FloorProps {
  index: number;
  active: SystemId | null;
  focusedFloor: number | null;
  exploded: boolean;
  quality: "low" | "high";
  mode: BuildingMode;
}

function Floor({
  index,
  active,
  focusedFloor,
  exploded,
  quality,
  mode,
}: FloorProps) {
  const group = useRef<THREE.Group>(null!);
  const glass = useRef<THREE.MeshStandardMaterial>(null!);
  const slabMat = useRef<THREE.MeshStandardMaterial>(null!);
  const baseY = index * FLOOR_HEIGHT;

  useFrame((_, dt) => {
    if (!group.current) return;
    const auto =
      smoothstep(sceneState.progress, 0.43, 0.53) *
      (1 - smoothstep(sceneState.progress, 0.63, 0.72));
    const amount = Math.max(exploded ? 1 : 0, auto);
    const target = baseY + index * 2.45 * amount;
    group.current.position.y = damp(group.current.position.y, target, 3.5, dt);
    if (glass.current) {
      let targetOpacity = 0.34 - smoothstep(sceneState.progress, 0.1, 0.3) * 0.24;
      if (mode === "xray") targetOpacity = 0.05;
      else if (mode === "transparent") targetOpacity = 0.08;
      else if (mode === "cutaway") targetOpacity = 0.03;
      else if (mode === "wireframe") targetOpacity = 0.12;
      glass.current.opacity = damp(glass.current.opacity, targetOpacity, 2.4, dt);
    }
    if (slabMat.current) {
      const faded = mode === "structural" || mode === "xray";
      const targetOpacity = faded ? 0.35 : 1;
      slabMat.current.opacity = damp(slabMat.current.opacity, targetOpacity, 2.4, dt);
    }
  });

  const panes = useMemo(() => {
    const list: { position: [number, number, number]; rotation: [number, number, number] }[] = [];
    const bay = 1.6;
    const cutFront = index >= 1;
    const cutSide = index >= 2;

    for (let x = -7.2; x <= 7.21; x += bay) {
      if (cutFront && x > 1.6) continue;
      list.push({ position: [x, 1.7, 5.44], rotation: [0, 0, 0] });
      list.push({ position: [x, 1.7, -5.44], rotation: [0, 0, 0] });
    }
    for (let z = -5.6; z <= 5.61; z += bay) {
      if (cutSide && z > 0) continue;
      list.push({ position: [7.92, 1.7, z], rotation: [0, Math.PI / 2, 0] });
      list.push({ position: [-7.92, 1.7, z], rotation: [0, Math.PI / 2, 0] });
    }
    return list;
  }, [index]);

  const mullions = useMemo(() => {
    const list: { position: [number, number, number]; rotation: [number, number, number] }[] = [];
    const bay = 1.6;
    const cutFront = index >= 1;
    const cutSide = index >= 2;
    for (let x = -8; x <= 8.01; x += bay) {
      if (cutFront && x > 1.6) continue;
      list.push({ position: [x, 1.7, 5.46], rotation: [0, 0, 0] });
      list.push({ position: [x, 1.7, -5.46], rotation: [0, 0, 0] });
    }
    for (let z = -5.6; z <= 5.61; z += bay) {
      if (cutSide && z > 0) continue;
      list.push({ position: [7.94, 1.7, z], rotation: [0, Math.PI / 2, 0] });
      list.push({ position: [-7.94, 1.7, z], rotation: [0, Math.PI / 2, 0] });
    }
    return list;
  }, [index]);

  return (
    <group ref={group} position={[0, baseY, 0]}>
      {/* slab & edge */}
      <mesh position={[0, -0.11, 0]} receiveShadow castShadow={quality === "high"}>
        <boxGeometry args={[BUILDING_WIDTH, 0.22, BUILDING_DEPTH]} />
        <meshStandardMaterial ref={slabMat} color={COLORS.slab} roughness={0.92} transparent />
      </mesh>
      <mesh position={[0, 0.18, 5.5]}>
        <boxGeometry args={[BUILDING_WIDTH, 0.4, 0.16]} />
        <meshStandardMaterial color={COLORS.slabEdge} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.18, -5.5]}>
        <boxGeometry args={[BUILDING_WIDTH, 0.4, 0.16]} />
        <meshStandardMaterial color={COLORS.slabEdge} roughness={0.9} />
      </mesh>
      <mesh position={[8, 0.18, 0]}>
        <boxGeometry args={[0.16, 0.4, BUILDING_DEPTH]} />
        <meshStandardMaterial color={COLORS.slabEdge} roughness={0.9} />
      </mesh>
      <mesh position={[-8, 0.18, 0]}>
        <boxGeometry args={[0.16, 0.4, BUILDING_DEPTH]} />
        <meshStandardMaterial color={COLORS.slabEdge} roughness={0.9} />
      </mesh>

      {/* glass */}
      <Instances limit={panes.length} range={panes.length}>
        <boxGeometry args={[1.54, 2.5, 0.035]} />
        <meshStandardMaterial
          ref={glass}
          color={COLORS.glass}
          metalness={0.15}
          roughness={0.08}
          transparent
          opacity={0.3}
          depthWrite={false}
          envMapIntensity={1.4}
        />
        {panes.map((pane, i) => (
          <Instance key={i} position={pane.position} rotation={pane.rotation} />
        ))}
      </Instances>

      {/* mullions */}
      <Instances limit={mullions.length} range={mullions.length}>
        <boxGeometry args={[0.055, 2.55, 0.1]} />
        <meshStandardMaterial color={COLORS.steel} metalness={0.55} roughness={0.45} />
        {mullions.map((m, i) => (
          <Instance key={i} position={m.position} rotation={m.rotation} />
        ))}
      </Instances>

      {/* mid transom */}
      <mesh position={[0, 1.6, 5.47]}>
        <boxGeometry args={[BUILDING_WIDTH, 0.045, 0.07]} />
        <meshStandardMaterial color={COLORS.steel} metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.6, -5.47]}>
        <boxGeometry args={[BUILDING_WIDTH, 0.045, 0.07]} />
        <meshStandardMaterial color={COLORS.steel} metalness={0.5} roughness={0.5} />
      </mesh>

      <Interior index={index} active={active} quality={quality} />
      {index === 0 && <GroundRoom />}

      <ElectricalFloor index={index} active={active} />
      <SecurityFloor index={index} active={active} />
      <NetworkFloor index={index} active={active} />
      <FireFloor index={index} active={active} />
      <AutomationFloor index={index} active={active} />
      <MepFloor active={active} />

      {focusedFloor === index && <FloorFrame />}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Interior                                                           */
/* ------------------------------------------------------------------ */

function Interior({ index, active, quality }: { index: number; active: SystemId | null; quality: "low" | "high" }) {
  const automation = active === "automation";
  const light = automation ? 1.5 : 0.85;

  const lights = [
    [-5.9, 2.98, 2.0], [-2.4, 2.98, 2.0], [1.0, 2.98, 2.0], [4.4, 2.98, 2.0],
    [-2.4, 2.98, -0.2], [1.0, 2.98, -0.2], [4.4, 2.98, -0.2], [6.6, 2.98, -3.8],
  ] as const;

  const desks = [
    [0.2, 1.2], [1.8, 1.2], [3.4, 1.2], [0.2, 3.3], [1.8, 3.3], [3.4, 3.3],
  ] as const;

  const columns = useMemo(() => {
    const list: [number, number, number][] = [];
    for (const x of [-7.4, 0, 3.7, 7.4]) {
      for (const z of [-4.9, 0, 4.9]) {
        list.push([x, 1.6, z]);
      }
    }
    return list;
  }, []);

  return (
    <group>
      {/* columns */}
      <Instances limit={columns.length} range={columns.length}>
        <boxGeometry args={[0.26, 3.2, 0.26]} />
        <meshStandardMaterial color={COLORS.concrete} roughness={0.85} />
        {columns.map((p, i) => (
          <Instance key={i} position={p} castShadow={quality === "high"} />
        ))}
      </Instances>

      {/* ceiling luminaires */}
      <Instances limit={lights.length} range={lights.length}>
        <boxGeometry args={[1.1, 0.035, 0.16]} />
        <meshStandardMaterial
          color="#fff9ea"
          emissive="#ffd9a1"
          emissiveIntensity={light}
          toneMapped={false}
        />
        {lights.map((p, i) => (
          <Instance key={i} position={[p[0], p[1], p[2]]} />
        ))}
      </Instances>

      {/* partitions */}
      {index > 0 && (
        <>
          <mesh position={[0.7, 1.25, -1.9]} castShadow={quality === "high"}>
            <boxGeometry args={[3.2, 2.5, 0.07]} />
            <meshStandardMaterial color={COLORS.interior} roughness={0.9} />
          </mesh>
          <mesh position={[5.1, 1.25, -1.9]} castShadow={quality === "high"}>
            <boxGeometry args={[3.7, 2.5, 0.07]} />
            <meshStandardMaterial color={COLORS.interior} roughness={0.9} />
          </mesh>
          <mesh position={[4.6, 1.25, -0.85]}>
            <boxGeometry args={[0.07, 2.5, 2.1]} />
            <meshStandardMaterial color={COLORS.interior} roughness={0.9} />
          </mesh>
        </>
      )}

      {/* desks */}
      <Instances limit={desks.length} range={desks.length}>
        <boxGeometry args={[1.3, 0.055, 0.66]} />
        <meshStandardMaterial color={COLORS.wood} roughness={0.6} />
        {desks.map(([x, z], i) => (
          <Instance key={i} position={[x, 0.74, z]} />
        ))}
      </Instances>
      <Instances limit={desks.length * 2} range={desks.length * 2}>
        <boxGeometry args={[0.04, 0.72, 0.5]} />
        <meshStandardMaterial color={COLORS.steelLight} metalness={0.4} roughness={0.6} />
        {desks.flatMap(([x, z], i) => [
          <Instance key={`a${i}`} position={[x - 0.55, 0.37, z]} />,
          <Instance key={`b${i}`} position={[x + 0.55, 0.37, z]} />,
        ])}
      </Instances>
      <Instances limit={desks.length} range={desks.length}>
        <boxGeometry args={[0.56, 0.34, 0.035]} />
        <meshStandardMaterial
          color="#222725"
          emissive="#5b7f86"
          emissiveIntensity={0.35}
          roughness={0.4}
        />
        {desks.map(([x, z], i) => (
          <Instance key={i} position={[x, 1.08, z - 0.05]} />
        ))}
      </Instances>
      <Instances limit={desks.length} range={desks.length}>
        <boxGeometry args={[0.44, 0.06, 0.42]} />
        <meshStandardMaterial color="#575d56" roughness={0.85} />
        {desks.map(([x, z], i) => (
          <Instance key={i} position={[x, 0.46, z + 0.7]} />
        ))}
      </Instances>

      {/* core */}
      <mesh position={[-4.8, 1.5, -2.2]} castShadow={quality === "high"}>
        <boxGeometry args={[3.2, 3.0, 2.8]} />
        <meshStandardMaterial color={COLORS.core} roughness={0.88} />
      </mesh>
      <mesh position={[-5.08, 1.15, -0.786]}>
        <boxGeometry args={[0.55, 2.3, 0.035]} />
        <meshStandardMaterial color="#9a9c96" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[-4.5, 1.15, -0.786]}>
        <boxGeometry args={[0.55, 2.3, 0.035]} />
        <meshStandardMaterial color="#9a9c96" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[-3.5, 1.1, -0.782]}>
        <boxGeometry args={[0.06, 0.14, 0.02]} />
        <meshStandardMaterial color={COLORS.accent} emissive={COLORS.accent} emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Ground floor lobby                                                 */
/* ------------------------------------------------------------------ */

function GroundRoom() {
  return (
    <group>
      {/* reception */}
      <mesh position={[1.2, 0.55, 2.6]} castShadow>
        <boxGeometry args={[2.6, 0.9, 0.7]} />
        <meshStandardMaterial color="#b9ac97" roughness={0.75} />
      </mesh>
      <mesh position={[1.2, 1.03, 2.6]}>
        <boxGeometry args={[2.8, 0.07, 0.84]} />
        <meshStandardMaterial color="#e5ded0" roughness={0.5} />
      </mesh>
      {/* feature wall */}
      <mesh position={[1.2, 1.5, 0.5]}>
        <boxGeometry args={[3.4, 2.9, 0.1]} />
        <meshStandardMaterial color="#cfc6b5" roughness={0.85} />
      </mesh>
      <mesh position={[1.2, 1.55, 0.56]}>
        <boxGeometry args={[2.5, 0.04, 0.02]} />
        <meshStandardMaterial color={COLORS.accent} emissive={COLORS.accent} emissiveIntensity={0.35} />
      </mesh>
      {/* seating */}
      <mesh position={[4.7, 0.3, 3.5]} castShadow>
        <boxGeometry args={[1.7, 0.5, 0.72]} />
        <meshStandardMaterial color="#6b7468" roughness={0.95} />
      </mesh>
      <mesh position={[4.7, 0.68, 3.84]}>
        <boxGeometry args={[1.7, 0.5, 0.14]} />
        <meshStandardMaterial color="#6b7468" roughness={0.95} />
      </mesh>
      <mesh position={[4.7, 0.3, 4.6]}>
        <boxGeometry args={[1.4, 0.36, 0.6]} />
        <meshStandardMaterial color="#8c8373" roughness={0.9} />
      </mesh>
      {/* entrance mat */}
      <mesh position={[0, 0.012, 4.9]}>
        <boxGeometry args={[3.6, 0.012, 1.1]} />
        <meshStandardMaterial color="#b5ada0" roughness={1} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Electrical                                                         */
/* ------------------------------------------------------------------ */

function ElectricalFloor({ index, active }: { index: number; active: SystemId | null }) {
  const on = active === "electrical";
  return (
    <group>
      {/* riser */}
      <mesh position={[-6.7, 1.6, -4.35]}>
        <boxGeometry args={[0.5, 3.2, 0.36]} />
        <meshStandardMaterial color="#8c8577" metalness={0.45} roughness={0.55} />
      </mesh>
      <mesh position={[-6.7, 1.6, -4.16]}>
        <boxGeometry args={[0.14, 3.15, 0.02]} />
        <meshStandardMaterial
          color={systemColor.electrical}
          emissive={systemColor.electrical}
          emissiveIntensity={on ? 0.9 : 0.18}
          metalness={0.6}
          roughness={0.3}
        />
      </mesh>

      {/* floor distribution board */}
      <group position={[-3.05, 1.5, -1.3]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 1.35, 0.22]} />
          <meshStandardMaterial color="#b9b3a6" metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[0.88, 1.15, 0.025]} />
          <meshStandardMaterial color="#dcd7cc" metalness={0.2} roughness={0.5} />
        </mesh>
        {[-0.28, 0, 0.28].map((y) =>
          [-0.28, -0.09, 0.1, 0.29].map((x) => (
            <mesh key={`${x}-${y}`} position={[x, y, 0.145]}>
              <boxGeometry args={[0.12, 0.17, 0.03]} />
              <meshStandardMaterial color="#3c403c" roughness={0.6} />
            </mesh>
          )),
        )}
        {[-0.25, 0.05, 0.35].map((x) => (
          <mesh key={x} position={[x, -0.46, 0.15]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#9fce9b" emissive="#9fce9b" emissiveIntensity={on ? 1.6 : 0.7} />
          </mesh>
        ))}
      </group>

      {/* conduits along the ceiling */}
      <mesh position={[-2.0, 2.93, -2.6]}>
        <boxGeometry args={[8.0, 0.035, 0.035]} />
        <meshStandardMaterial color="#726b5e" metalness={0.4} roughness={0.6} />
      </mesh>
      <mesh position={[-2.0, 2.88, -2.45]}>
        <boxGeometry args={[8.0, 0.03, 0.03]} />
        <meshStandardMaterial color="#726b5e" metalness={0.4} roughness={0.6} />
      </mesh>

      {index === 0 && (
        <group position={[-6.4, 0, -4.1]}>
          {[-0.9, 0, 0.9].map((x) => (
            <group key={x} position={[x, 1.05, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.82, 2.1, 0.62]} />
                <meshStandardMaterial color="#a9a396" metalness={0.35} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.5, 0.32]}>
                <boxGeometry args={[0.6, 0.28, 0.02]} />
                <meshStandardMaterial color="#30342f" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.25, 0.32]}>
                <boxGeometry args={[0.04, 0.9, 0.02]} />
                <meshStandardMaterial color="#c8a05a" metalness={0.7} roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {index === 0 && (
        <group position={[-2.2, 0, -4.5]}>
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[1.4, 1.5, 0.8]} />
            <meshStandardMaterial color="#8c887e" metalness={0.4} roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.55, 0]}>
            <boxGeometry args={[1.5, 0.1, 0.9]} />
            <meshStandardMaterial color="#6d6a62" metalness={0.4} roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Security                                                           */
/* ------------------------------------------------------------------ */

function CameraUnit({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, -0.16, 0]}>
        <boxGeometry args={[0.1, 0.32, 0.1]} />
        <meshStandardMaterial color={COLORS.steelLight} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.13, 0.42, 16]} />
        <meshStandardMaterial color="#dfe0da" metalness={0.2} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.39]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.05, 20]} />
        <meshStandardMaterial color="#1f2424" metalness={0.5} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.02, 16]} />
        <meshStandardMaterial color="#5d7c86" emissive="#5d7c86" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0.13, 0.16]}>
        <boxGeometry args={[0.24, 0.04, 0.4]} />
        <meshStandardMaterial color="#d5d5cf" metalness={0.2} roughness={0.5} />
      </mesh>
    </group>
  );
}

function CoverageCone({
  position,
  direction,
  color,
}: {
  position: [number, number, number];
  direction: [number, number, number];
  color: string;
}) {
  const quaternion = useMemo(() => {
    const dir = new THREE.Vector3(...direction).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }, [direction]);

  return (
    <mesh
      position={[
        position[0] + direction[0] * 2.6,
        position[1] + direction[1] * 2.6,
        position[2] + direction[2] * 2.6,
      ]}
      quaternion={quaternion}
    >
      <coneGeometry args={[2.4, 5.2, 28, 1, true]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.11}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function SecurityFloor({
  index,
  active,
}: {
  index: number;
  active: SystemId | null;
}) {
  const on = active === "security";
  return (
    <group>
      {(index === 0 || index === 2 || index === 4) && (
        <>
          <CameraUnit position={[7.72, 2.55, 5.1]} rotation={[0.18, 0.7, 0]} />
          <CameraUnit position={[-7.72, 2.55, 5.1]} rotation={[0.18, -0.7, 0]} />
        </>
      )}
      {(index === 1 || index === 3 || index === 5) && (
        <>
          <CameraUnit position={[7.72, 2.55, -5.1]} rotation={[0.18, 2.4, 0]} />
          <CameraUnit position={[-7.72, 2.55, -5.1]} rotation={[0.18, -2.4, 0]} />
        </>
      )}

      {on && (
        <>
          <CoverageCone position={[7.72, 2.55, 5.1]} direction={[0.5, -0.7, 0.55]} color={systemColor.security} />
          <CoverageCone position={[-7.72, 2.55, 5.1]} direction={[-0.5, -0.7, 0.55]} color={systemColor.security} />
          {index === 1 && (
            <CoverageCone position={[7.72, 2.55, -5.1]} direction={[0.5, -0.7, -0.55]} color={systemColor.security} />
          )}
        </>
      )}

      {/* access reader at the core */}
      <mesh position={[-3.0, 1.35, -0.62]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.14, 0.24, 0.04]} />
        <meshStandardMaterial color="#252a27" roughness={0.4} />
      </mesh>
      <mesh position={[-3.02, 1.4, -0.62]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.03, 0.03, 0.012]} />
        <meshStandardMaterial color="#93d3a2" emissive="#93d3a2" emissiveIntensity={on ? 2 : 0.8} />
      </mesh>

      {/* video door station at entry */}
      {index === 0 && (
        <>
          <mesh position={[-1.5, 1.35, 5.38]}>
            <boxGeometry args={[0.2, 0.28, 0.04]} />
            <meshStandardMaterial color="#252a27" roughness={0.35} />
          </mesh>
          <mesh position={[-1.5, 1.4, 5.41]}>
            <boxGeometry args={[0.09, 0.09, 0.012]} />
            <meshStandardMaterial color="#7fa9b2" emissive="#7fa9b2" emissiveIntensity={0.6} />
          </mesh>

          {/* security room */}
          <group position={[2.4, 0, -4.0]}>
            <mesh position={[0, 0.62, 0.3]} castShadow>
              <boxGeometry args={[2.2, 0.08, 1.0]} />
              <meshStandardMaterial color="#8d8577" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.3, 0.3]}>
              <boxGeometry args={[2.0, 0.6, 0.85]} />
              <meshStandardMaterial color="#6e675b" roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.75, -0.75]}>
              <boxGeometry args={[2.5, 1.2, 0.08]} />
              <meshStandardMaterial color="#3a3f3b" roughness={0.6} />
            </mesh>
            {[-0.85, -0.28, 0.28, 0.85].map((x) => (
              <mesh key={x} position={[x, 1.78, -0.7]}>
                <boxGeometry args={[0.48, 0.7, 0.04]} />
                <meshStandardMaterial
                  color="#1f2a2c"
                  emissive="#4f7680"
                  emissiveIntensity={on ? 0.9 : 0.45}
                  roughness={0.25}
                />
              </mesh>
            ))}
            <mesh position={[2.1, 0.35, -0.2]}>
              <boxGeometry args={[0.55, 0.7, 0.35]} />
              <meshStandardMaterial color="#2f3431" roughness={0.6} />
            </mesh>
          </group>
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Network                                                            */
/* ------------------------------------------------------------------ */

function NetworkRack({ position, active }: { position: [number, number, number]; active: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.78, 2.0, 0.72]} />
        <meshStandardMaterial color="#313633" metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.0, 0.37]}>
        <boxGeometry args={[0.68, 1.86, 0.02]} />
        <meshStandardMaterial color="#1d211f" roughness={0.45} />
      </mesh>
      {[1.55, 1.32, 1.09, 0.86, 0.63, 0.4].map((y) => (
        <group key={y} position={[0, y, 0.39]}>
          <mesh>
            <boxGeometry args={[0.62, 0.11, 0.02]} />
            <meshStandardMaterial color="#4a514d" metalness={0.4} roughness={0.5} />
          </mesh>
          {[-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].map((x) => (
            <mesh key={x} position={[x, 0, 0.015]}>
              <boxGeometry args={[0.035, 0.045, 0.012]} />
              <meshStandardMaterial color="#9cbaa4" emissive="#8fd6a2" emissiveIntensity={active ? 1.1 : 0.25} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 2.04, 0]}>
        <boxGeometry args={[0.82, 0.05, 0.76]} />
        <meshStandardMaterial color="#3d423e" metalness={0.4} roughness={0.5} />
      </mesh>
    </group>
  );
}

function NetworkPulse({ active, y, z }: { active: boolean; y: number; z: number }) {
  const group = useRef<THREE.Group>(null!);
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const travel = ((t * 1.6 + i * 2.6) % 12) - 6;
      child.position.x = travel;
      child.visible = active;
    });
  });
  return (
    <group ref={group} position={[0, y, z]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshBasicMaterial color="#7ea4d8" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function NetworkFloor({ index, active }: { index: number; active: SystemId | null }) {
  const on = active === "network";
  return (
    <group>
      {/* horizontal tray */}
      <mesh position={[0.6, 2.88, 0.9]}>
        <boxGeometry args={[13.2, 0.035, 0.52]} />
        <meshStandardMaterial color="#777468" metalness={0.35} roughness={0.6} />
      </mesh>
      <mesh position={[0.6, 2.93, 0.65]}>
        <boxGeometry args={[13.2, 0.12, 0.025]} />
        <meshStandardMaterial color="#777468" metalness={0.35} roughness={0.6} />
      </mesh>
      <mesh position={[0.6, 2.93, 1.15]}>
        <boxGeometry args={[13.2, 0.12, 0.025]} />
        <meshStandardMaterial color="#777468" metalness={0.35} roughness={0.6} />
      </mesh>

      {/* vertical tray */}
      <mesh position={[5.4, 1.6, -4.35]}>
        <boxGeometry args={[0.5, 3.2, 0.3]} />
        <meshStandardMaterial color="#777468" metalness={0.35} roughness={0.6} />
      </mesh>

      <NetworkPulse active={on} y={2.78} z={0.9} />

      {/* data outlets */}
      <mesh position={[-3.0, 1.2, -2.8]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.16, 0.11, 0.02]} />
        <meshStandardMaterial color="#e6e1d5" roughness={0.6} />
      </mesh>
      <mesh position={[4.64, 1.2, 0.4]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.16, 0.11, 0.02]} />
        <meshStandardMaterial color="#e6e1d5" roughness={0.6} />
      </mesh>

      {index === 0 && (
        <group position={[6.0, 0, -3.5]}>
          <NetworkRack position={[-0.55, 0, 0]} active={on} />
          <NetworkRack position={[0.55, 0, 0]} active={on} />
          <mesh position={[0, 2.2, 0]}>
            <boxGeometry args={[2.0, 0.06, 0.8]} />
            <meshStandardMaterial color="#5f5b51" metalness={0.3} roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Fire & safety                                                       */
/* ------------------------------------------------------------------ */

function FireFloor({ index, active }: { index: number; active: SystemId | null }) {
  const on = active === "fire";
  const heads = [-5.4, -2.4, 0.6, 3.6, 6.6];
  return (
    <group>
      <mesh position={[0, 2.9, 1.9]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 14, 12]} />
        <meshStandardMaterial
          color={systemColor.fire}
          emissive={systemColor.fire}
          emissiveIntensity={on ? 0.5 : 0.05}
          metalness={0.3}
          roughness={0.5}
        />
      </mesh>
      {heads.map((x) => (
        <group key={x} position={[x, 2.78, 1.9]}>
          <mesh>
            <cylinderGeometry args={[0.018, 0.018, 0.2, 8]} />
            <meshStandardMaterial color="#a05a44" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.07, 0.055, 0.04, 12]} />
            <meshStandardMaterial color="#b9a58d" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      ))}

      <Instances limit={4} range={4}>
        <cylinderGeometry args={[0.1, 0.1, 0.035, 16]} />
        <meshStandardMaterial color="#f1eee7" roughness={0.6} />
        {[
          [-1.0, 2.99, -0.8],
          [2.0, 2.99, -0.8],
          [4.8, 2.99, 2.8],
          [-5.4, 2.99, 0.4],
        ].map((p, i) => (
          <Instance key={i} position={p as [number, number, number]} />
        ))}
      </Instances>

      {/* emergency luminaire */}
      <mesh position={[-3.0, 2.35, -2.0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.3, 0.12, 0.07]} />
        <meshStandardMaterial color="#e8e4d9" roughness={0.5} />
      </mesh>
      <mesh position={[-3.0, 2.35, -1.96]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.12, 0.04, 0.02]} />
        <meshStandardMaterial color="#9fd6a6" emissive="#9fd6a6" emissiveIntensity={on ? 1.8 : 0.6} />
      </mesh>

      {index === 0 && (
        <>
          <group position={[3.4, 1.1, 4.95]} rotation={[0, Math.PI, 0]}>
            <mesh>
              <boxGeometry args={[0.95, 1.3, 0.22]} />
              <meshStandardMaterial color="#9c3f2f" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.2, 0.125]}>
              <boxGeometry args={[0.6, 0.34, 0.02]} />
              <meshStandardMaterial color="#2b2620" roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.32, 0.125]}>
              <boxGeometry args={[0.34, 0.2, 0.015]} />
              <meshStandardMaterial color="#d7cdbd" roughness={0.5} />
            </mesh>
            <mesh position={[0.28, 0.5, 0.13]}>
              <sphereGeometry args={[0.035, 12, 12]} />
              <meshStandardMaterial color="#e0a08c" emissive="#e0a08c" emissiveIntensity={on ? 2 : 0.7} />
            </mesh>
          </group>
          <mesh position={[4.5, 1.45, 4.9]} rotation={[0, Math.PI, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.16, 16]} />
            <meshStandardMaterial color="#a24b36" metalness={0.2} roughness={0.5} />
          </mesh>
          <mesh position={[-2.4, 1.25, -0.7]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.16, 0.2, 0.05]} />
            <meshStandardMaterial color="#a24b36" roughness={0.5} />
          </mesh>
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Automation                                                         */
/* ------------------------------------------------------------------ */

function AutomationFloor({ index, active }: { index: number; active: SystemId | null }) {
  const on = active === "automation";
  return (
    <group>
      {/* touch panel */}
      <mesh position={[-2.9, 1.55, 0.45]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.4, 0.62, 0.06]} />
        <meshStandardMaterial color="#252a27" roughness={0.3} />
      </mesh>
      <mesh position={[-2.93, 1.55, 0.45]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.3, 0.5, 0.012]} />
        <meshStandardMaterial
          color="#1f2724"
          emissive="#9a8fb0"
          emissiveIntensity={on ? 1.1 : 0.4}
          roughness={0.2}
        />
      </mesh>

      {/* scene keypad by the lift */}
      <mesh position={[-3.02, 1.45, 0.95]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.12, 0.2, 0.03]} />
        <meshStandardMaterial color="#2d322e" roughness={0.4} />
      </mesh>

      {/* presence sensor */}
      <mesh position={[1.4, 2.97, 1.4]}>
        <cylinderGeometry args={[0.06, 0.06, 0.03, 14]} />
        <meshStandardMaterial color="#e5e0d5" roughness={0.5} />
      </mesh>

      {/* automated shading on some bays */}
      {(index === 2 || index === 4) &&
        [-6.4, -3.2, 0].map((x) => (
          <group key={x} position={[x, 2.55, 5.34]}>
            <mesh>
              <boxGeometry args={[1.45, 0.16, 0.16]} />
              <meshStandardMaterial color="#d3ccbe" roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.62, 0.02]}>
              <boxGeometry args={[1.42, 1.08, 0.02]} />
              <meshStandardMaterial color="#b9af9d" roughness={0.95} />
            </mesh>
          </group>
        ))}

      {index === 0 && (
        <group position={[0.4, 0, 1.0]} rotation={[0, 0, 0]}>
          <mesh position={[0, 1.9, -0.4]}>
            <boxGeometry args={[0.5, 0.7, 0.2]} />
            <meshStandardMaterial color="#3a3f3b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.9, -0.29]}>
            <boxGeometry args={[0.05, 0.05, 0.02]} />
            <meshStandardMaterial color="#a99bc1" emissive="#a99bc1" emissiveIntensity={on ? 1.6 : 0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  MEP                                                                */
/* ------------------------------------------------------------------ */

function MepFloor({ active }: { active: SystemId | null }) {
  const on = active === "mep";
  return (
    <group>
      {/* supply duct riser */}
      <mesh position={[6.8, 1.6, -3.9]}>
        <boxGeometry args={[0.86, 3.2, 0.7]} />
        <meshStandardMaterial color="#9aa0a0" metalness={0.55} roughness={0.42} />
      </mesh>
      {[0.6, 1.6, 2.6].map((y) => (
        <mesh key={y} position={[6.8, y, -3.9]}>
          <boxGeometry args={[0.9, 0.05, 0.74]} />
          <meshStandardMaterial color="#797f7f" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}

      {/* branch duct */}
      <mesh position={[4.0, 2.52, -2.4]}>
        <boxGeometry args={[5.6, 0.52, 0.62]} />
        <meshStandardMaterial color="#a3a9a8" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[1.6, 2.52, -2.4]}>
        <boxGeometry args={[0.08, 0.6, 0.7]} />
        <meshStandardMaterial color="#7d8382" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* chilled water risers */}
      <mesh position={[5.9, 1.6, -4.35]} rotation={[Math.PI, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 3.2, 12]} />
        <meshStandardMaterial color="#5b7c8c" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[6.15, 1.6, -4.35]}>
        <cylinderGeometry args={[0.05, 0.05, 3.2, 12]} />
        <meshStandardMaterial color="#8a6f63" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* plumbing stack */}
      <mesh position={[7.45, 1.6, 2.4]}>
        <cylinderGeometry args={[0.075, 0.075, 3.2, 12]} />
        <meshStandardMaterial color="#cfc9bc" metalness={0.2} roughness={0.5} />
      </mesh>

      {/* fan coil unit */}
      <mesh position={[-0.8, 2.62, -0.9]}>
        <boxGeometry args={[1.0, 0.34, 0.56]} />
        <meshStandardMaterial color="#9ba1a0" metalness={0.45} roughness={0.5} />
      </mesh>
      <mesh position={[-0.8, 2.62, -0.61]}>
        <boxGeometry args={[0.86, 0.22, 0.02]} />
        <meshStandardMaterial color="#565c5b" metalness={0.4} roughness={0.6} />
      </mesh>

      {on && (
        <mesh position={[4.0, 2.2, -2.4]}>
          <boxGeometry args={[5.6, 0.02, 0.66]} />
          <meshBasicMaterial color={systemColor.mep} transparent opacity={0.16} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Roof                                                               */
/* ------------------------------------------------------------------ */

function Roof({ exploded, focusedFloor, quality }: { exploded: boolean; focusedFloor: number | null; quality: "low" | "high" }) {
  const group = useRef<THREE.Group>(null!);
  const baseY = FLOOR_COUNT * FLOOR_HEIGHT;

  useFrame((_, dt) => {
    if (!group.current) return;
    const auto =
      smoothstep(sceneState.progress, 0.43, 0.53) *
      (1 - smoothstep(sceneState.progress, 0.63, 0.72));
    const amount = Math.max(exploded ? 1 : 0, auto);
    group.current.position.y = damp(group.current.position.y, baseY + (FLOOR_COUNT + 0.4) * 2.45 * amount, 3.5, dt);
  });

  return (
    <group ref={group} position={[0, baseY, 0]}>
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <boxGeometry args={[BUILDING_WIDTH, 0.2, BUILDING_DEPTH]} />
        <meshStandardMaterial color="#c9c3b6" roughness={0.95} />
      </mesh>
      {[
        [0, 0.55, 5.44, 16.1, 0.7, 0.2],
        [0, 0.55, -5.44, 16.1, 0.7, 0.2],
        [7.94, 0.55, 0, 0.2, 0.7, 11],
        [-7.94, 0.55, 0, 0.2, 0.7, 11],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} castShadow={quality === "high"}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#ded9cd" roughness={0.9} />
        </mesh>
      ))}

      {/* AHU */}
      <group position={[-1.0, 1.05, 0.3]}>
        <mesh castShadow={quality === "high"}>
          <boxGeometry args={[3.4, 1.5, 1.9]} />
          <meshStandardMaterial color="#b9b8af" metalness={0.35} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.76, 0]}>
          <boxGeometry args={[3.5, 0.06, 2.0]} />
          <meshStandardMaterial color="#9b9a91" metalness={0.4} roughness={0.5} />
        </mesh>
        {[-0.95, 0, 0.95].map((x) => (
          <mesh key={x} position={[x, 0.82, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.1, 24]} />
            <meshStandardMaterial color="#6d7473" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[1.75, 0, 0]}>
          <boxGeometry args={[0.1, 0.7, 0.6]} />
          <meshStandardMaterial color="#8e9695" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* chiller */}
      <group position={[3.6, 0.65, -1.6]}>
        <mesh castShadow={quality === "high"}>
          <boxGeometry args={[2.4, 1.1, 1.5]} />
          <meshStandardMaterial color="#a8adaa" metalness={0.5} roughness={0.45} />
        </mesh>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.6, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.12, 24]} />
            <meshStandardMaterial color="#666d6c" metalness={0.65} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[-1.1, 0.1, -0.8]}>
          <boxGeometry args={[0.14, 0.6, 0.3]} />
          <meshStandardMaterial color="#657c8a" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* water tank */}
      <group position={[5.1, 1.0, 2.7]}>
        <mesh castShadow={quality === "high"}>
          <cylinderGeometry args={[1.05, 1.05, 1.7, 28]} />
          <meshStandardMaterial color="#d9d4c8" metalness={0.25} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.88, 0]}>
          <cylinderGeometry args={[1.08, 1.08, 0.08, 28]} />
          <meshStandardMaterial color="#b7b1a3" metalness={0.3} roughness={0.6} />
        </mesh>
      </group>

      {/* solar array */}
      <group position={[4.3, 0.55, -3.7]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[i * 1.75 - 2.6, 0.35, 0]} rotation={[-0.32, 0, 0]}>
            <mesh castShadow={quality === "high"}>
              <boxGeometry args={[1.55, 0.06, 1.9]} />
              <meshStandardMaterial color="#2c3e55" metalness={0.6} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.045, 0]}>
              <boxGeometry args={[1.45, 0.02, 0.04]} />
              <meshStandardMaterial color="#8ea6bd" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {[-2.6, 2.6].map((x) => (
          <mesh key={x} position={[x + 0.9, 0.1, 0]}>
            <boxGeometry args={[0.1, 0.55, 1.7]} />
            <meshStandardMaterial color="#6d7473" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* lightning arrester */}
      <group position={[7.3, 0.2, -4.6]}>
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.03, 0.045, 2.6, 8]} />
          <meshStandardMaterial color="#8a8f8a" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color="#c09a5c" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* lift overrun */}
      <mesh position={[-4.9, 1.25, -2.2]} castShadow={quality === "high"}>
        <boxGeometry args={[3.0, 2.5, 2.6]} />
        <meshStandardMaterial color="#cfc9bc" roughness={0.9} />
      </mesh>

      {/* penetrations */}
      <mesh position={[6.8, 0.75, -3.9]}>
        <boxGeometry args={[0.86, 1.2, 0.7]} />
        <meshStandardMaterial color="#9aa0a0" metalness={0.55} roughness={0.42} />
      </mesh>
      <mesh position={[5.9, 0.75, -4.35]}>
        <cylinderGeometry args={[0.065, 0.065, 1.2, 12]} />
        <meshStandardMaterial color="#5b7c8c" metalness={0.5} roughness={0.4} />
      </mesh>

      {focusedFloor === 6 && <FloorFrame />}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Focus frame                                                        */
/* ------------------------------------------------------------------ */

function FloorFrame() {
  return (
    <group position={[0, 0.06, 0]}>
      {[
        [0, 5.58, 16.4, 0.05],
        [0, -5.58, 16.4, 0.05],
        [8.16, 0, 0.05, 11.2],
        [-8.16, 0, 0.05, 11.2],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0, z]}>
          <boxGeometry args={[i < 2 ? w : 0.05, 0.05, i < 2 ? 0.05 : d]} />
          <meshBasicMaterial color="#a64e2e" transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Hotspots                                                           */
/* ------------------------------------------------------------------ */

function Hotspot({
  systemId,
  position,
  visible,
  onSelect,
}: {
  systemId: SystemId;
  position: [number, number, number];
  visible: boolean;
  onSelect: SelectHandler;
}) {
  const color = systemColor[systemId];
  const pulse = useRef<THREE.Group>(null!);

  useFrame((state) => {
    if (!pulse.current) return;
    const s = 1 + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.08;
    pulse.current.scale.setScalar(s);
  });

  const handleOver = () => {
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "";
  };

  return (
    <group position={position} visible={visible}>
      <Billboard>
        <group ref={pulse}>
          <mesh>
            <circleGeometry args={[0.13, 20]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh>
            <ringGeometry args={[0.24, 0.265, 40]} />
            <meshBasicMaterial color={color} transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </Billboard>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(systemId);
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <sphereGeometry args={[0.95, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Site                                                               */
/* ------------------------------------------------------------------ */

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.13, 1.4, 8]} />
        <meshStandardMaterial color={COLORS.trunk} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow>
        <icosahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial color={COLORS.leaf} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0.42, 2.35, 0.18]} castShadow>
        <icosahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial color={COLORS.leafDark} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-0.4, 2.28, -0.22]}>
        <icosahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color={COLORS.leaf} roughness={0.95} flatShading />
      </mesh>
    </group>
  );
}

function Site({
  quality,
  faded,
}: {
  quality: "low" | "high";
  faded: boolean;
}) {
  const groundOpacity = faded ? 0.16 : 1;
  return (
    <group>
      <mesh position={[0, -0.51, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[80, 72]} />
        <meshStandardMaterial color={COLORS.ground} roughness={1} transparent opacity={groundOpacity} depthWrite={!faded} />
      </mesh>

      <mesh position={[0, -0.2, 1.2]} receiveShadow>
        <boxGeometry args={[25, 0.4, 21]} />
        <meshStandardMaterial color="#ddd7ca" roughness={0.95} transparent opacity={faded ? 0.25 : 1} depthWrite={!faded} />
      </mesh>

      {/* entrance steps */}
      {[
        [0, -0.06, 5.95, 7.4, 0.12, 0.9],
        [0, -0.18, 6.75, 8.0, 0.1, 0.9],
        [0, -0.3, 7.55, 8.6, 0.1, 0.9],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#d2cbba" roughness={0.9} />
        </mesh>
      ))}

      {/* canopy */}
      <mesh position={[0, 3.35, 6.35]} castShadow={quality === "high"}>
        <boxGeometry args={[7.0, 0.18, 3.1]} />
        <meshStandardMaterial color="#e3ded2" roughness={0.7} metalness={0.1} />
      </mesh>
      {[-2.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 1.55, 7.55]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 3.1, 10]} />
          <meshStandardMaterial color="#585d58" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}

      {/* trees */}
      <Tree position={[-10.5, 0, 4.5]} scale={1.05} />
      <Tree position={[-11.3, 0, -2.6]} scale={0.9} />
      <Tree position={[10.6, 0, 5.6]} scale={1} />
      <Tree position={[11.4, 0, -3.5]} scale={1.15} />
      <Tree position={[-9.6, 0, 9.2]} scale={0.8} />
      <Tree position={[9.7, 0, 9.7]} scale={0.85} />

      {/* benches */}
      {[
        [-5.2, 6.9],
        [5.2, 8.2],
      ].map(([x, z]) => (
        <group key={x} position={[x, 0.12, z]}>
          <mesh position={[0, 0.34, 0]}>
            <boxGeometry args={[1.8, 0.08, 0.45]} />
            <meshStandardMaterial color={COLORS.wood} roughness={0.7} />
          </mesh>
          <mesh position={[-0.7, 0.16, 0]}>
            <boxGeometry args={[0.08, 0.32, 0.4]} />
            <meshStandardMaterial color="#5d615b" metalness={0.4} />
          </mesh>
          <mesh position={[0.7, 0.16, 0]}>
            <boxGeometry args={[0.08, 0.32, 0.4]} />
            <meshStandardMaterial color="#5d615b" metalness={0.4} />
          </mesh>
        </group>
      ))}

      {/* planters */}
      {[
        [-8.7, 0.3, 6.8],
        [8.7, 0.3, 8.0],
        [-3.9, 0.3, 8.6],
      ].map(([x, y, z]) => (
        <group key={x} position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[1.5, 0.6, 0.9]} />
            <meshStandardMaterial color="#c3bca9" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <icosahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial color={COLORS.leafDark} roughness={1} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Assembly                                                           */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Basement & foundations                                              */
/* ------------------------------------------------------------------ */

function Basement({
  visible,
  exploded,
  quality,
}: {
  visible: boolean;
  exploded: boolean;
  quality: "low" | "high";
}) {
  const group = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    if (!group.current) return;
    const target = exploded ? -3.4 : -0.35;
    group.current.position.y = damp(group.current.position.y, target, 3.2, dt);
  });

  const footings = useMemo(() => {
    const list: [number, number][] = [];
    for (const x of [-7.4, -3.7, 0, 3.7, 7.4]) {
      for (const z of [-4.9, 0, 4.9]) list.push([x, z]);
    }
    return list;
  }, []);

  return (
    <group ref={group} position={[0, -0.35, 0]} visible={visible}>
      {/* raft */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[BUILDING_WIDTH + 1, 0.35, BUILDING_DEPTH + 1]} />
        <meshStandardMaterial color="#c4bda9" roughness={0.95} />
      </mesh>
      {/* footings under columns */}
      {footings.map(([x, z], i) => (
        <mesh key={i} position={[x, -1.05, z]} castShadow={quality === "high"}>
          <boxGeometry args={[1.3, 1.3, 1.3]} />
          <meshStandardMaterial color="#b7b09e" roughness={0.95} />
        </mesh>
      ))}
      {/* underground water tank */}
      <group position={[5, -1.15, -2]}>
        <mesh castShadow={quality === "high"}>
          <cylinderGeometry args={[1.7, 1.7, 1.9, 28]} />
          <meshStandardMaterial color="#b9c4c2" metalness={0.3} roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[1.74, 1.74, 0.1, 28]} />
          <meshStandardMaterial color="#93a5a1" metalness={0.35} roughness={0.5} />
        </mesh>
      </group>
      {/* pump set */}
      <group position={[-4.2, -0.95, -2]}>
        <mesh castShadow={quality === "high"}>
          <boxGeometry args={[1.5, 0.7, 0.9]} />
          <meshStandardMaterial color="#5f7378" metalness={0.5} roughness={0.45} />
        </mesh>
        <mesh position={[0.45, 0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3, 0.3, 0.9, 20]} />
          <meshStandardMaterial color="#7d8f96" metalness={0.55} roughness={0.4} />
        </mesh>
        <mesh position={[-0.55, 0.62, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.7, 14]} />
          <meshStandardMaterial color="#a8b4b8" metalness={0.6} roughness={0.35} />
        </mesh>
      </group>
      {/* earthing pit */}
      <group position={[-6.6, -0.9, 3.2]}>
        <mesh>
          <boxGeometry args={[1.1, 0.14, 1.1]} />
          <meshStandardMaterial color="#8a7a5f" roughness={0.7} metalness={0.5} />
        </mesh>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.3, 10]} />
          <meshStandardMaterial color="#b07a3e" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* underground conduit & drainage runs */}
      <mesh position={[-2, -0.55, 4.2]}>
        <boxGeometry args={[9, 0.12, 0.3]} />
        <meshStandardMaterial color="#7a8287" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[2, -0.62, -4]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.16, 0.16, 12, 14]} />
        <meshStandardMaterial color="#6e7f85" metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh position={[-6.8, -0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 5, 10]} />
        <meshStandardMaterial color="#b07a3e" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Assembly                                                           */
/* ------------------------------------------------------------------ */

interface BuildingProps {
  active: SystemId | null;
  focusedFloor: number | null;
  exploded: boolean;
  quality: "low" | "high";
  onSelect: SelectHandler;
  mode?: BuildingMode;
}

export function Building({
  active,
  focusedFloor,
  exploded,
  quality,
  onSelect,
  mode = "complete",
}: BuildingProps) {
  const root = useRef<THREE.Group>(null!);
  const effectiveActive = MODE_SYSTEM[mode] ?? active;
  const explodedEff = exploded || mode === "exploded";
  const showBasement = mode === "underground" || explodedEff;
  const groundFaded = mode === "underground" || mode === "xray";

  useEffect(() => {
    const group = root.current;
    if (!group) return;
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.wireframe = mode === "wireframe";
            material.needsUpdate = true;
          }
        }
      }
    });
  }, [mode, explodedEff]);

  return (
    <group ref={root}>
      <Site quality={quality} faded={groundFaded} />
      <Basement visible={showBasement} exploded={explodedEff} quality={quality} />
      {Array.from({ length: FLOOR_COUNT }, (_, i) => (
        <Floor
          key={i}
          index={i}
          active={effectiveActive}
          focusedFloor={focusedFloor}
          exploded={explodedEff}
          quality={quality}
          mode={mode}
        />
      ))}
      <Roof exploded={explodedEff} focusedFloor={focusedFloor} quality={quality} />
      {effectiveActive && mode !== "wireframe" && <TracePath systemId={effectiveActive} />}

      <Hotspot systemId="electrical" position={[-6.7, 5.2, -4.3]} visible={focusedFloor === null} onSelect={onSelect} />
      <Hotspot systemId="security" position={[7.78, 4.9, 5.15]} visible={focusedFloor === null} onSelect={onSelect} />
      <Hotspot systemId="network" position={[5.5, 3.0, -3.5]} visible={focusedFloor === null} onSelect={onSelect} />
      <Hotspot systemId="fire" position={[3.6, 10.2, 2.0]} visible={focusedFloor === null} onSelect={onSelect} />
      <Hotspot systemId="mep" position={[6.8, 14.2, -3.9]} visible={focusedFloor === null} onSelect={onSelect} />
      <Hotspot systemId="automation" position={[-2.9, 7.4, 0.5]} visible={focusedFloor === null} onSelect={onSelect} />
    </group>
  );
}
