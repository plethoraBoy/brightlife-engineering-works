"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Instance, Instances, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { systems, type SystemId } from "@/lib/content";
import { damp, sceneState, smoothstep } from "./sceneState";
import {
  asphaltTex,
  concreteTex,
  facadeTex,
  leafTex,
  plasterTex,
  signTex,
  tileTex,
  woodTex,
} from "./textures";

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

export function TracePath({ systemId }: { systemId: SystemId }) {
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
  const wallMat = useRef<THREE.MeshStandardMaterial>(null!);
  const frameMat = useRef<THREE.MeshStandardMaterial>(null!);
  const baseY = index * FLOOR_HEIGHT;

  useFrame((_, dt) => {
    if (!group.current) return;
    const auto =
      smoothstep(sceneState.progress, 0.43, 0.53) *
      (1 - smoothstep(sceneState.progress, 0.63, 0.72));
    const amount = Math.max(exploded ? 1 : 0, auto);
    const target = baseY + index * 2.45 * amount;
    group.current.position.y = damp(group.current.position.y, target, 3.5, dt);

    const storyFade = sceneState.scrollActive
      ? 1 - smoothstep(sceneState.progress, 0.08, 0.28) * 0.85
      : 1;
    let wallTarget = 1;
    if (mode === "xray") wallTarget = 0.08;
    else if (mode === "cutaway") wallTarget = 0.05;
    else if (mode === "transparent") wallTarget = 0.15;
    else if (mode === "structural") wallTarget = 0.4;
    else if (mode === "wireframe") wallTarget = 0.3;
    else if (mode === "electrical" || mode === "security" || mode === "network" || mode === "fire" || mode === "automation" || mode === "mep") wallTarget = 0.45;
    wallTarget *= storyFade;
    if (wallMat.current) {
      wallMat.current.opacity = damp(wallMat.current.opacity, wallTarget, 3, dt);
      wallMat.current.depthWrite = wallMat.current.opacity > 0.6;
    }
    if (frameMat.current) {
      const ft = Math.max(wallTarget * 0.92, mode === "complete" || mode === "architectural" ? 1 : 0.12);
      frameMat.current.opacity = damp(frameMat.current.opacity, ft, 3, dt);
      frameMat.current.depthWrite = frameMat.current.opacity > 0.6;
    }
    if (glass.current) {
      let targetOpacity = 0.46;
      if (mode === "xray") targetOpacity = 0.06;
      else if (mode === "cutaway") targetOpacity = 0.04;
      else if (mode === "transparent") targetOpacity = 0.1;
      else if (mode === "wireframe") targetOpacity = 0.15;
      else if (mode === "structural") targetOpacity = 0.3;
      else if (mode === "electrical" || mode === "security" || mode === "network" || mode === "fire" || mode === "automation" || mode === "mep") targetOpacity = 0.22;
      targetOpacity *= sceneState.scrollActive
        ? 1 - smoothstep(sceneState.progress, 0.08, 0.28) * 0.65
        : 1;
      glass.current.opacity = damp(glass.current.opacity, targetOpacity, 2.6, dt);
    }
    if (slabMat.current) {
      const faded = mode === "structural" || mode === "xray";
      const targetOpacity = faded ? 0.35 : 1;
      slabMat.current.opacity = damp(slabMat.current.opacity, targetOpacity, 2.4, dt);
    }
  });

  /* Solid punched-wall facade: plaster segments around real window openings. */
  const facade = useMemo(() => {
    type Seg = { p: [number, number, number]; s: [number, number, number] };
    type Win = { c: number; w: number; axis: "x" | "z"; fixed: number; ry: number };
    const walls: Seg[] = [];
    const frames: Seg[] = [];
    const windows: (Win & { y: number; h: number })[] = [];
    const SILL = 0.85;
    const HEAD = 2.35;
    const CY = (SILL + HEAD) / 2;
    const WH = HEAD - SILL;

    const run = (
      axis: "x" | "z",
      fixed: number,
      from: number,
      to: number,
      wins: { c: number; w: number }[],
      doorGap?: [number, number],
    ) => {
      const seg = (a: number, b: number, y0: number, y1: number, depth = 0.18) => {
        if (b - a < 0.05 || y1 - y0 < 0.05) return;
        const mid = (a + b) / 2;
        const len = b - a;
        const h = y1 - y0;
        const ym = (y0 + y1) / 2;
        if (axis === "x") walls.push({ p: [mid, ym, fixed], s: [len, h, depth] });
        else walls.push({ p: [fixed, ym, mid], s: [depth, h, len] });
      };
      if (doorGap) {
        seg(from, doorGap[0], 0, SILL);
        seg(doorGap[1], to, 0, SILL);
        seg(from, to, 2.5, FLOOR_HEIGHT);
      } else {
        seg(from, to, 0, SILL);
        seg(from, to, HEAD, FLOOR_HEIGHT);
      }
      const sorted = [...wins].sort((p, q) => p.c - q.c);
      let cursor = from;
      for (const win of sorted) {
        const a = win.c - win.w / 2;
        seg(cursor, a, SILL, HEAD);
        windows.push({
          c: win.c,
          w: win.w,
          axis,
          fixed,
          ry: axis === "x" ? 0 : Math.PI / 2,
          y: CY,
          h: WH,
        });
        cursor = win.c + win.w / 2;
      }
      seg(cursor, to, SILL, HEAD);
    };

    const frontWins = [-6.1, -3.7, -1.3, 1.3, 3.7, 6.1].map((c) => ({ c, w: 1.5 }));
    const backWins = [-5.5, -2.8, 0, 2.8, 5.5].map((c) => ({ c, w: 1.3 }));
    const sideWins = [-3.6, -1.2, 1.2, 3.6].map((c) => ({ c, w: 1.4 }));

    if (index === 0) {
      run("x", 5.41, -8, 8, frontWins.filter((w) => Math.abs(w.c) > 1.4), [-1.35, 1.35]);
    } else {
      run("x", 5.41, -8, 8, frontWins);
    }
    run("x", -5.41, -8, 8, backWins);
    run("z", 7.91, -5.5, 5.5, sideWins);
    run("z", -7.91, -5.5, 5.5, sideWins);

    /* Aluminium frames, mullions, sills, lintels. */
    for (const win of windows) {
      const fseg = (along: number, y: number, len: number, h: number, out: number) => {
        if (win.axis === "x") {
          frames.push({ p: [along, y, win.fixed + out], s: [len, h, 0.09] });
        } else {
          const side = Math.sign(win.fixed);
          frames.push({ p: [win.fixed + side * Math.abs(out), y, along], s: [0.09, h, len] });
        }
      };
      const off = win.axis === "x" ? Math.sign(win.fixed) * 0.02 : 0.02;
      fseg(win.c, win.y + win.h / 2, win.w + 0.1, 0.08, off); // head
      fseg(win.c, win.y - win.h / 2, win.w + 0.1, 0.08, off); // sill rail
      fseg(win.c - win.w / 2, win.y, 0.08, win.h, off); // jambs
      fseg(win.c + win.w / 2, win.y, 0.08, win.h, off);
      fseg(win.c, win.y, 0.055, win.h, off); // centre mullion
      fseg(win.c, win.y + 0.18, win.w, 0.05, off); // transom
      // concrete sill + lintel proud of the wall
      if (win.axis === "x") {
        walls.push({ p: [win.c, win.y - win.h / 2 - 0.03, win.fixed + Math.sign(win.fixed) * 0.05], s: [win.w + 0.26, 0.07, 0.3] });
        walls.push({ p: [win.c, win.y + win.h / 2 + 0.07, win.fixed + Math.sign(win.fixed) * 0.03], s: [win.w + 0.2, 0.13, 0.24] });
      } else {
        const side = Math.sign(win.fixed);
        walls.push({ p: [win.fixed + side * 0.05, win.y - win.h / 2 - 0.03, win.c], s: [0.3, 0.07, win.w + 0.26] });
        walls.push({ p: [win.fixed + side * 0.03, win.y + win.h / 2 + 0.07, win.c], s: [0.24, 0.13, win.w + 0.2] });
      }
    }

    /* Front sun-shade fins between piers. */
    if (index >= 1) {
      for (const x of [-4.9, -2.5, 0, 2.5, 4.9]) {
        walls.push({ p: [x, 1.62, 5.62], s: [0.1, 2.55, 0.36] });
      }
    }

    /* Balconies (front, upper floors) with slab + railing geometry targets. */
    const balconySlabs: Seg[] = [];
    if (index >= 1) {
      for (const bx of [-3.7, 3.7]) {
        balconySlabs.push({ p: [bx, 0.1, 6.12], s: [3.3, 0.18, 1.35] });
        frames.push({ p: [bx, 1.08, 6.76], s: [3.3, 0.06, 0.06] });
        frames.push({ p: [bx - 1.62, 1.08, 6.12], s: [0.06, 0.06, 1.3] });
        frames.push({ p: [bx + 1.62, 1.08, 6.12], s: [0.06, 0.06, 1.3] });
        for (let x = bx - 1.55; x <= bx + 1.56; x += 0.31) {
          frames.push({ p: [x, 0.62, 6.76], s: [0.035, 0.88, 0.035] });
        }
        for (const sx of [bx - 1.62, bx + 1.62]) {
          for (let z = 5.6; z <= 6.7; z += 0.31) {
            frames.push({ p: [sx, 0.62, z], s: [0.035, 0.88, 0.035] });
          }
        }
      }
    }

    return { walls, frames, windows, balconySlabs };
  }, [index]);

  return (
    <group ref={group} position={[0, baseY, 0]}>
      {/* slab & edge */}
      <mesh position={[0, -0.11, 0]} receiveShadow castShadow={quality === "high"}>
        <boxGeometry args={[BUILDING_WIDTH, 0.22, BUILDING_DEPTH]} />
        <meshStandardMaterial ref={slabMat} map={concreteTex} color="#ddd6c6" roughness={0.94} transparent />
      </mesh>
      {[
        { p: [0, 0.18, 5.5] as const, a: [BUILDING_WIDTH, 0.4, 0.16] as const },
        { p: [0, 0.18, -5.5] as const, a: [BUILDING_WIDTH, 0.4, 0.16] as const },
        { p: [8, 0.18, 0] as const, a: [0.16, 0.4, BUILDING_DEPTH] as const },
        { p: [-8, 0.18, 0] as const, a: [0.16, 0.4, BUILDING_DEPTH] as const },
      ].map((edge, i) => (
        <mesh key={i} position={[edge.p[0], edge.p[1], edge.p[2]]}>
          <boxGeometry args={[edge.a[0], edge.a[1], edge.a[2]]} />
          <meshStandardMaterial map={concreteTex} color="#cfc8b8" roughness={0.92} />
        </mesh>
      ))}

      {/* vitrified tile floor finish */}
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <boxGeometry args={[BUILDING_WIDTH - 0.36, 0.05, BUILDING_DEPTH - 0.36]} />
        <meshStandardMaterial map={tileTex} roughness={0.32} metalness={0.04} envMapIntensity={0.75} />
      </mesh>

      {/* solid plaster walls with punched openings */}
      <Instances limit={facade.walls.length} range={facade.walls.length}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          ref={wallMat}
          map={plasterTex}
          bumpMap={plasterTex}
          bumpScale={0.6}
          color="#e6dfd0"
          roughness={0.94}
          transparent
        />
        {facade.walls.map((seg, i) => (
          <Instance key={i} position={seg.p} scale={seg.s} />
        ))}
      </Instances>

      {/* balcony slabs share the wall material so they fade in x-ray/cutaway */}
      {facade.balconySlabs.map((seg, i) => (
        <mesh key={i} position={seg.p}>
          <boxGeometry args={[seg.s[0], seg.s[1], seg.s[2]]} />
          <meshStandardMaterial map={concreteTex} color="#d5cec0" roughness={0.9} />
        </mesh>
      ))}

      {/* aluminium window frames / mullions / balcony railings */}
      <Instances limit={facade.frames.length} range={facade.frames.length}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          ref={frameMat}
          color="#59605d"
          metalness={0.68}
          roughness={0.42}
          transparent
        />
        {facade.frames.map((seg, i) => (
          <Instance key={i} position={seg.p} scale={seg.s} />
        ))}
      </Instances>

      {/* reflective glazing */}
      <Instances limit={facade.windows.length} range={facade.windows.length}>
        <boxGeometry args={[1, 1, 0.035]} />
        <meshStandardMaterial
          ref={glass}
          color="#84a7b8"
          metalness={0.12}
          roughness={0.06}
          transparent
          opacity={0.5}
          depthWrite={false}
          envMapIntensity={2.1}
        />
        {facade.windows.map((win, i) => (
          <Instance
            key={i}
            position={[win.axis === "x" ? win.c : win.fixed, win.y, win.axis === "x" ? win.fixed : win.c]}
            rotation={[0, win.ry, 0]}
            scale={[win.w, win.h, 1]}
          />
        ))}
      </Instances>

      {/* external AC outdoor units + downpipe (upper floors) */}
      {index >= 1 && (
        <group>
          {[-1.3, 4.9].map((x) => (
            <group key={x} position={[x, 0.62, 5.74]}>
              <mesh castShadow={quality === "high"}>
                <boxGeometry args={[0.92, 0.62, 0.34]} />
                <meshStandardMaterial color="#ccd0c9" metalness={0.35} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.21, 0.21, 0.03, 24]} />
                <meshStandardMaterial color="#2e3230" metalness={0.4} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.38, 0.05]}>
                <boxGeometry args={[0.96, 0.05, 0.4]} />
                <meshStandardMaterial color="#9aa09a" metalness={0.5} roughness={0.45} />
              </mesh>
            </group>
          ))}
          <mesh position={[7.74, 1.6, 5.6]}>
            <cylinderGeometry args={[0.055, 0.055, FLOOR_HEIGHT, 10]} />
            <meshStandardMaterial color="#9aa09c" metalness={0.45} roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* entrance: glazed double doors + signage band (ground floor) */}
      {index === 0 && (
        <group>
          {[-0.64, 0.64].map((x) => (
            <mesh key={x} position={[x, 1.22, 5.44]}>
              <boxGeometry args={[1.18, 2.44, 0.05]} />
              <meshStandardMaterial color="#8fa9b5" metalness={0.15} roughness={0.08} transparent opacity={0.42} depthWrite={false} envMapIntensity={1.8} />
            </mesh>
          ))}
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, 1.15, 5.52]}>
              <cylinderGeometry args={[0.025, 0.025, 0.85, 10]} />
              <meshStandardMaterial color="#b9beba" metalness={0.85} roughness={0.28} />
            </mesh>
          ))}
          <mesh position={[0, 2.84, 5.55]}>
            <boxGeometry args={[5.5, 0.78, 0.12]} />
            <meshStandardMaterial map={signTex} roughness={0.55} metalness={0.15} />
          </mesh>
        </group>
      )}

      <Interior index={index} active={active} quality={quality} mode={mode} />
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

function Interior({
  index,
  active,
  quality,
  mode,
}: {
  index: number;
  active: SystemId | null;
  quality: "low" | "high";
  mode: BuildingMode;
}) {
  const automation = active === "automation";
  const light = automation ? 1.5 : 0.85;
  const partitionOpacity =
    mode === "xray" || mode === "cutaway" || mode === "transparent" ? 0.22 : mode === "structural" ? 0.5 : 1;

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
          {[
            { p: [0.7, 1.25, -1.9] as const, a: [3.2, 2.5, 0.07] as const },
            { p: [5.1, 1.25, -1.9] as const, a: [3.7, 2.5, 0.07] as const },
            { p: [4.6, 1.25, -0.85] as const, a: [0.07, 2.5, 2.1] as const },
          ].map((w, i) => (
            <mesh key={i} position={[w.p[0], w.p[1], w.p[2]]} castShadow={quality === "high"}>
              <boxGeometry args={[w.a[0], w.a[1], w.a[2]]} />
              <meshStandardMaterial map={plasterTex} color="#eae4d6" roughness={0.94} transparent opacity={partitionOpacity} />
            </mesh>
          ))}
          {/* timber doors, one ajar */}
          <group position={[2.35, 0, -1.9]} rotation={[0, 0.5, 0]}>
            <mesh position={[0.45, 1.05, 0]} castShadow={quality === "high"}>
              <boxGeometry args={[0.9, 2.1, 0.045]} />
              <meshStandardMaterial map={woodTex} color="#b98d5f" roughness={0.62} />
            </mesh>
            <mesh position={[0.78, 1.05, 0.06]}>
              <sphereGeometry args={[0.035, 10, 10]} />
              <meshStandardMaterial color="#b9beba" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        </>
      )}

      {/* furnished zones */}
      <>
        {/* lounge: rug, sofa, coffee table, floor lamp */}
        <mesh position={[-5.1, 0.065, 3.0]} receiveShadow>
          <boxGeometry args={[3.4, 0.02, 2.3]} />
          <meshStandardMaterial color="#9a8a70" roughness={1} />
        </mesh>
        <group position={[-5.2, 0, 3.2]} rotation={[0, 0.1, 0]}>
          <RoundedBox args={[2.3, 0.48, 0.95]} radius={0.07} smoothness={3} position={[0, 0.36, 0]} castShadow={quality === "high"}>
            <meshStandardMaterial color="#68705f" roughness={0.96} />
          </RoundedBox>
          <RoundedBox args={[2.3, 0.62, 0.24]} radius={0.07} smoothness={3} position={[0, 0.78, -0.38]} castShadow={quality === "high"}>
            <meshStandardMaterial color="#626b5a" roughness={0.96} />
          </RoundedBox>
          {[-1.04, 1.04].map((x) => (
            <RoundedBox key={x} args={[0.24, 0.34, 0.95]} radius={0.06} smoothness={3} position={[x, 0.72, 0]}>
              <meshStandardMaterial color="#5d6657" roughness={0.96} />
            </RoundedBox>
          ))}
          {[-0.55, 0.55].map((x) => (
            <RoundedBox key={x} args={[1.0, 0.16, 0.8]} radius={0.06} smoothness={3} position={[x, 0.64, 0.03]}>
              <meshStandardMaterial color="#757e6c" roughness={0.97} />
            </RoundedBox>
          ))}
        </group>
        <group position={[-5.15, 0, 2.0]} rotation={[0, 0.35, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow={quality === "high"}>
            <boxGeometry args={[1.25, 0.05, 0.62]} />
            <meshStandardMaterial map={woodTex} color="#a87f57" roughness={0.55} />
          </mesh>
          <mesh position={[0.18, 0.465, 0.05]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[0.34, 0.015, 0.26]} />
            <meshStandardMaterial color="#ece9e0" roughness={0.8} />
          </mesh>
        </group>
        <group position={[-3.55, 0, 3.5]}>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 1.6, 10]} />
            <meshStandardMaterial color="#3c4040" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.62, 0]}>
            <cylinderGeometry args={[0.16, 0.22, 0.3, 20, 1, true]} />
            <meshStandardMaterial color="#e8dcc2" emissive="#ffcf96" emissiveIntensity={0.55} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        </group>

        {/* conference table + chairs */}
        <group position={[5.3, 0, -3.5]}>
          <RoundedBox args={[3.1, 0.09, 1.45]} radius={0.03} smoothness={2} position={[0, 0.74, 0]} castShadow={quality === "high"}>
            <meshStandardMaterial map={woodTex} color="#9c7a55" roughness={0.5} />
          </RoundedBox>
          {[-1.3, 1.3].map((x) => (
            <mesh key={x} position={[x, 0.36, 0]}>
              <boxGeometry args={[0.08, 0.72, 1.15]} />
              <meshStandardMaterial color="#4a4f4a" metalness={0.5} roughness={0.45} />
            </mesh>
          ))}
          {[-1.0, 0, 1.0].map((x) => (
            <group key={x}>
              {[-1, 1].map((s) => (
                <group key={s} position={[x, 0, s * 1.18]} rotation={[0, s > 0 ? Math.PI : 0, 0]}>
                  <mesh position={[0, 0.46, 0]} castShadow={quality === "high"}>
                    <boxGeometry args={[0.52, 0.05, 0.48]} />
                    <meshStandardMaterial color="#3e4442" roughness={0.7} />
                  </mesh>
                  <mesh position={[0, 0.78, -0.22]}>
                    <boxGeometry args={[0.52, 0.6, 0.05]} />
                    <meshStandardMaterial color="#454b48" roughness={0.7} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>

        {index === 1 && (
          <group position={[5.7, 0, 3.3]} rotation={[0, -0.08, 0]}>
            <mesh position={[0, 0.72, -1.12]} castShadow={quality === "high"}>
              <boxGeometry args={[1.65, 1.05, 0.09]} />
              <meshStandardMaterial map={woodTex} color="#8a6849" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.28, 0]} castShadow={quality === "high"}>
              <boxGeometry args={[1.6, 0.32, 2.25]} />
              <meshStandardMaterial map={woodTex} color="#977550" roughness={0.62} />
            </mesh>
            <RoundedBox args={[1.5, 0.24, 2.12]} radius={0.06} smoothness={3} position={[0, 0.54, 0]}>
              <meshStandardMaterial color="#e9e5db" roughness={0.95} />
            </RoundedBox>
            <mesh position={[0, 0.66, 0.32]}>
              <boxGeometry args={[1.52, 0.08, 1.35]} />
              <meshStandardMaterial color="#77856f" roughness={0.97} />
            </mesh>
            {[-0.4, 0.4].map((x) => (
              <RoundedBox key={x} args={[0.58, 0.15, 0.38]} radius={0.06} smoothness={3} position={[x, 0.72, -0.8]}>
                <meshStandardMaterial color="#f2efe6" roughness={0.95} />
              </RoundedBox>
            ))}
          </group>
        )}

        {index === 3 && (
          <group position={[-6.1, 0, -4.55]}>
            <mesh position={[0, 0.46, 0.3]} castShadow={quality === "high"}>
              <boxGeometry args={[3.4, 0.92, 0.66]} />
              <meshStandardMaterial color="#cfc9bb" roughness={0.55} metalness={0.08} />
            </mesh>
            <mesh position={[0, 0.95, 0.32]}>
              <boxGeometry args={[3.5, 0.05, 0.72]} />
              <meshStandardMaterial color="#3f4442" roughness={0.35} />
            </mesh>
            <mesh position={[-0.9, 0.99, 0.32]}>
              <boxGeometry args={[0.8, 0.02, 0.45]} />
              <meshStandardMaterial color="#8d979c" metalness={0.8} roughness={0.3} />
            </mesh>
            {[-0.35, 0.15].map((x) => (
              <mesh key={x} position={[x + 0.9, 0.985, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.13, 0.13, 0.015, 24]} />
                <meshStandardMaterial color="#191c1c" roughness={0.35} />
              </mesh>
            ))}
            <mesh position={[0, 2.05, 0.18]}>
              <boxGeometry args={[3.4, 0.75, 0.36]} />
              <meshStandardMaterial map={woodTex} color="#b08a5e" roughness={0.6} />
            </mesh>
            <group position={[2.25, 0, 0.35]}>
              <mesh position={[0, 0.95, 0]} castShadow={quality === "high"}>
                <boxGeometry args={[0.85, 1.9, 0.7]} />
                <meshStandardMaterial color="#b9beb9" metalness={0.65} roughness={0.35} />
              </mesh>
              <mesh position={[-0.3, 1.05, 0.37]}>
                <boxGeometry args={[0.05, 0.6, 0.03]} />
                <meshStandardMaterial color="#6d7470" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          </group>
        )}

        {index === 2 && (
          <group position={[-7.55, 0, 0.6]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 1.05, 0]} castShadow={quality === "high"}>
              <boxGeometry args={[2.5, 2.1, 0.34]} />
              <meshStandardMaterial map={woodTex} color="#7d5c3e" roughness={0.62} />
            </mesh>
            {[0.45, 1.05, 1.65].map((y) => (
              <mesh key={y} position={[0, y, 0.2]}>
                <boxGeometry args={[2.3, 0.04, 0.06]} />
                <meshStandardMaterial color="#5d4630" roughness={0.6} />
              </mesh>
            ))}
            {Array.from({ length: 20 }, (_, i) => {
              const shelf = Math.floor(i / 7);
              const x = -0.95 + (i % 7) * 0.3 + (i % 3) * 0.03;
              const tones = ["#7a4a3a", "#44586b", "#6d7a5a", "#8a7a52", "#54475f", "#935f43"];
              return (
                <mesh key={i} position={[x, 0.72 + shelf * 0.6, 0.2]}>
                  <boxGeometry args={[0.16, 0.42 + (i % 4) * 0.04, 0.05]} />
                  <meshStandardMaterial color={tones[i % tones.length]} roughness={0.85} />
                </mesh>
              );
            })}
          </group>
        )}
      </>

      {/* desks */}
      <Instances limit={desks.length} range={desks.length}>
        <boxGeometry args={[1.3, 0.055, 0.66]} />
        <meshStandardMaterial map={woodTex} color="#c09a6d" roughness={0.58} />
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
      {Array.from({ length: 9 }, (_, i) => -0.35 + i * 0.39).map((x) => (
        <mesh key={x} position={[x, 1.5, 0.575]}>
          <boxGeometry args={[0.09, 2.7, 0.04]} />
          <meshStandardMaterial map={woodTex} color="#a87f57" roughness={0.6} />
        </mesh>
      ))}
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

export function ElectricalFloor({ index, active }: { index: number; active: SystemId | null }) {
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

export function SecurityFloor({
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

export function NetworkFloor({ index, active }: { index: number; active: SystemId | null }) {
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

export function FireFloor({ index, active }: { index: number; active: SystemId | null }) {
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

export function AutomationFloor({ index, active }: { index: number; active: SystemId | null }) {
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

export function MepFloor({ active }: { active: SystemId | null }) {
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
        <meshStandardMaterial map={concreteTex} color="#c6bda9" roughness={0.95} />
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

export function FloorFrame() {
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

export function Hotspot({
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

const canopyGeos = new Map<number, THREE.BufferGeometry>();
function canopyGeo(seed: number) {
  const existing = canopyGeos.get(seed);
  if (existing) return existing;
  const geo = new THREE.SphereGeometry(1, 20, 16);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 5.1 + seed) * 0.08 +
      Math.sin(v.y * 6.3 + seed * 2.1) * 0.07 +
      Math.sin(v.z * 4.4 + seed * 3.7) * 0.08;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y * 0.86, v.z);
  }
  geo.computeVertexNormals();
  canopyGeos.set(seed, geo);
  return geo;
}

function Tree({
  position,
  scale = 1,
  seed = 1,
}: {
  position: [number, number, number];
  scale?: number;
  seed?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.16, 1.5, 10]} />
        <meshStandardMaterial color={COLORS.trunk} roughness={0.95} />
      </mesh>
      <mesh position={[0.3, 1.55, 0.08]} rotation={[0, 0, -0.7]} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 0.9, 8]} />
        <meshStandardMaterial color={COLORS.trunk} roughness={0.95} />
      </mesh>
      <mesh position={[-0.28, 1.5, -0.06]} rotation={[0.2, 0, 0.65]} castShadow>
        <cylinderGeometry args={[0.04, 0.065, 0.85, 8]} />
        <meshStandardMaterial color={COLORS.trunk} roughness={0.95} />
      </mesh>
      <mesh
        position={[0, 2.05, 0]}
        scale={[1.05, 0.95, 1.05]}
        geometry={canopyGeo(seed)}
        castShadow
      >
        <meshStandardMaterial color="#7e8f76" roughness={0.98} map={leafTex} />
      </mesh>
      <mesh
        position={[0.55, 2.55, 0.2]}
        scale={[0.68, 0.6, 0.68]}
        geometry={canopyGeo(seed + 10)}
        castShadow
      >
        <meshStandardMaterial color="#6d7f66" roughness={0.98} map={leafTex} />
      </mesh>
      <mesh
        position={[-0.52, 2.45, -0.25]}
        scale={[0.6, 0.55, 0.6]}
        geometry={canopyGeo(seed + 20)}
      >
        <meshStandardMaterial color="#85987a" roughness={0.98} map={leafTex} />
      </mesh>
    </group>
  );
}

function Car({
  position,
  ry,
  color,
}: {
  position: [number, number, number];
  ry: number;
  color: string;
}) {
  return (
    <group position={position} rotation={[0, ry, 0]}>
      <RoundedBox args={[4.25, 0.58, 1.78]} radius={0.14} smoothness={4} position={[0, 0.58, 0]} castShadow>
        <meshStandardMaterial color={color} metalness={0.55} roughness={0.34} envMapIntensity={1.1} />
      </RoundedBox>
      <RoundedBox args={[2.25, 0.52, 1.62]} radius={0.16} smoothness={4} position={[-0.25, 1.08, 0]} castShadow>
        <meshStandardMaterial color="#20282c" metalness={0.2} roughness={0.12} envMapIntensity={1.6} />
      </RoundedBox>
      {[
        [-1.45, 0.82],
        [1.45, 0.82],
        [-1.45, -0.82],
        [1.45, -0.82],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.34, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.22, 20]} />
          <meshStandardMaterial color="#17191a" roughness={0.85} />
        </mesh>
      ))}
      {[0.68, -0.68].map((z) => (
        <mesh key={z} position={[2.13, 0.62, z]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.05, 0.14, 0.42]} />
          <meshStandardMaterial color="#e8e2c8" emissive="#ffdf9e" emissiveIntensity={0.25} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Site({
  quality,
  faded,
  evening,
}: {
  quality: "low" | "high";
  faded: boolean;
  evening: boolean;
}) {
  const groundOpacity = faded ? 0.16 : 1;
  const neighbours = useMemo(
    () => [
      { p: [-46, 6, -8] as const, s: [14, 13, 12] as const, tex: facadeTex(101, "#cbbfa8", 5, 7) },
      { p: [-48, 5, 18] as const, s: [12, 10.5, 11] as const, tex: facadeTex(211, "#bfb4a0", 4, 6) },
      { p: [47, 8, -16] as const, s: [15, 17, 13] as const, tex: facadeTex(307, "#cfc3ae", 6, 7) },
      { p: [52, 6, 14] as const, s: [13, 12.5, 11] as const, tex: facadeTex(401, "#c2b6a2", 5, 6) },
      { p: [-24, 9, -44] as const, s: [16, 19, 13] as const, tex: facadeTex(503, "#d2c8b4", 7, 7) },
      { p: [24, 7, -45] as const, s: [14, 15, 12] as const, tex: facadeTex(601, "#c9bda6", 6, 7) },
    ],
    [],
  );
  return (
    <group>
      <mesh position={[0, -0.51, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[80, 72]} />
        <meshStandardMaterial color={COLORS.ground} roughness={1} transparent opacity={groundOpacity} depthWrite={!faded} />
      </mesh>

      <mesh position={[0, -0.2, 1.2]} receiveShadow>
        <boxGeometry args={[25, 0.4, 21]} />
        <meshStandardMaterial map={tileTex} color="#d8d0bf" roughness={0.85} transparent opacity={faded ? 0.25 : 1} depthWrite={!faded} />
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

      {/* road, footpath and markings */}
      <mesh position={[0, -0.47, 16.2]} receiveShadow>
        <boxGeometry args={[160, 0.07, 7.2]} />
        <meshStandardMaterial map={asphaltTex} color="#9aa0a3" roughness={0.96} />
      </mesh>
      <mesh position={[0, -0.44, 12.15]} receiveShadow>
        <boxGeometry args={[160, 0.14, 1.9]} />
        <meshStandardMaterial map={concreteTex} color="#c9c2b2" roughness={0.94} />
      </mesh>
      <mesh position={[0, -0.42, 13.05]}>
        <boxGeometry args={[160, 0.03, 0.16]} />
        <meshStandardMaterial color="#ddd8ca" roughness={0.8} />
      </mesh>
      {Array.from({ length: 21 }, (_, i) => -40 + i * 4).map((x) => (
        <mesh key={x} position={[x, -0.425, 16.2]}>
          <boxGeometry args={[2.1, 0.015, 0.15]} />
          <meshStandardMaterial color="#e3ddcc" roughness={0.75} />
        </mesh>
      ))}

      {/* compound wall + sliding gate */}
      <group>
        {[
          { p: [-12.3, 0.85, 1.2] as const, a: [0.25, 1.7, 20.8] as const },
          { p: [12.3, 0.85, 1.2] as const, a: [0.25, 1.7, 20.8] as const },
          { p: [0, 0.85, -9.2] as const, a: [24.6, 1.7, 0.25] as const },
          { p: [-7.3, 0.85, 11.55] as const, a: [10, 1.7, 0.25] as const },
          { p: [7.3, 0.85, 11.55] as const, a: [10, 1.7, 0.25] as const },
        ].map((w, i) => (
          <group key={i}>
            <mesh position={[w.p[0], w.p[1], w.p[2]]} castShadow={quality === "high"}>
              <boxGeometry args={[w.a[0], w.a[1], w.a[2]]} />
              <meshStandardMaterial map={plasterTex} color="#d9d0bd" roughness={0.95} />
            </mesh>
            <mesh position={[w.p[0], 1.76, w.p[2]]}>
              <boxGeometry args={[w.a[0] === 0.25 ? 0.38 : w.a[0] + 0.06, 0.12, w.a[2] === 0.25 ? 0.38 : w.a[2] + 0.06]} />
              <meshStandardMaterial map={concreteTex} color="#c6bda8" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {[-2.35, 2.35].map((x) => (
          <group key={x} position={[x, 0, 11.55]}>
            <mesh position={[0, 1.0, 0]} castShadow={quality === "high"}>
              <boxGeometry args={[0.52, 2.0, 0.52]} />
              <meshStandardMaterial map={concreteTex} color="#cbc2ae" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.06, 0]}>
              <boxGeometry args={[0.66, 0.12, 0.66]} />
              <meshStandardMaterial map={concreteTex} color="#b7ae99" roughness={0.9} />
            </mesh>
          </group>
        ))}
        <group position={[1.15, 0, 11.55]}>
          {[0, 1].map((r) => (
            <mesh key={r} position={[0, r === 0 ? 0.18 : 1.5, 0]}>
              <boxGeometry args={[3.7, 0.08, 0.06]} />
              <meshStandardMaterial color="#33383a" metalness={0.65} roughness={0.45} />
            </mesh>
          ))}
          {Array.from({ length: 13 }, (_, i) => -1.8 + i * 0.3).map((x) => (
            <mesh key={x} position={[x, 0.84, 0]}>
              <boxGeometry args={[0.045, 1.36, 0.045]} />
              <meshStandardMaterial color="#3d4345" metalness={0.65} roughness={0.45} />
            </mesh>
          ))}
        </group>
      </group>

      {/* parking bay + cars */}
      <group>
        <mesh position={[10.5, 0.02, -1]} receiveShadow>
          <boxGeometry args={[2.9, 0.04, 12.5]} />
          <meshStandardMaterial map={asphaltTex} color="#8f9598" roughness={0.95} />
        </mesh>
        {[-6.2, -3.4, -0.6, 2.2, 5.0].map((z) => (
          <mesh key={z} position={[10.5, 0.045, z]}>
            <boxGeometry args={[2.7, 0.012, 0.1]} />
            <meshStandardMaterial color="#e3ddcc" roughness={0.8} />
          </mesh>
        ))}
        <Car position={[10.5, 0, -2.0]} ry={Math.PI / 2} color="#7d8a94" />
        <Car position={[10.5, 0, 3.6]} ry={-Math.PI / 2} color="#8a4f3d" />
      </group>

      {/* neighbouring buildings */}
      <group>
        {neighbours.map((b, i) => (
          <group key={i} position={[b.p[0], 0, b.p[2]]}>
            <mesh position={[0, b.p[1] - 0.5, 0]}>
              <boxGeometry args={[b.s[0], b.s[1], b.s[2]]} />
              <meshStandardMaterial map={b.tex} roughness={0.92} />
            </mesh>
            <mesh position={[0, b.p[1] + b.s[1] / 2 - 0.44, 0]}>
              <boxGeometry args={[b.s[0] + 0.25, 0.22, b.s[2] + 0.25]} />
              <meshStandardMaterial map={concreteTex} color="#bfb6a4" roughness={0.92} />
            </mesh>
            {i % 2 === 0 && (
              <mesh position={[b.s[0] * 0.28, b.p[1] + b.s[1] / 2 + 0.45, 0]} castShadow={quality === "high"}>
                <cylinderGeometry args={[0.95, 0.95, 1.25, 20]} />
                <meshStandardMaterial color="#3a3f42" roughness={0.7} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* street lights */}
      {[-15, 15].map((x) => (
        <group key={x} position={[x, -0.4, 12.35]}>
          <mesh position={[0, 2.6, 0]} castShadow={quality === "high"}>
            <cylinderGeometry args={[0.055, 0.08, 5.2, 12]} />
            <meshStandardMaterial color="#46504c" metalness={0.6} roughness={0.45} />
          </mesh>
          <mesh position={[0, 5.15, 0.85]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 1.8, 10]} />
            <meshStandardMaterial color="#46504c" metalness={0.6} roughness={0.45} />
          </mesh>
          <mesh position={[0, 5.12, 1.78]}>
            <boxGeometry args={[0.72, 0.12, 0.3]} />
            <meshStandardMaterial
              color="#2e3331"
              emissive="#ffc582"
              emissiveIntensity={evening ? 2.4 : 0}
              roughness={0.5}
            />
          </mesh>
        </group>
      ))}

      {/* entrance bollards */}
      {[-3.4, 3.4].map((x) => (
        <mesh key={x} position={[x, 0.45, 9.6]} castShadow={quality === "high"}>
          <cylinderGeometry args={[0.09, 0.09, 0.9, 14]} />
          <meshStandardMaterial color="#a9aeaa" metalness={0.8} roughness={0.32} />
        </mesh>
      ))}

      {/* trees */}
      <Tree position={[-10.5, 0, 4.5]} scale={2.2} seed={3} />
      <Tree position={[-11.3, 0, -2.6]} scale={1.9} seed={17} />
      <Tree position={[10.6, 0, 5.6]} scale={2.1} seed={29} />
      <Tree position={[11.4, 0, -3.5]} scale={2.4} seed={41} />
      <Tree position={[-9.6, 0, 9.2]} scale={1.7} seed={53} />
      <Tree position={[9.7, 0, 9.7]} scale={1.8} seed={67} />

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
          <mesh position={[0, 0.62, 0]} scale={[0.72, 0.6, 0.6]} geometry={canopyGeo(83 + Math.abs(x))}>
            <meshStandardMaterial color={COLORS.leafDark} roughness={1} />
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
  evening?: boolean;
}

export function Building({
  active,
  focusedFloor,
  exploded,
  quality,
  onSelect,
  mode = "complete",
  evening = false,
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
      <Site quality={quality} faded={groundFaded} evening={evening} />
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
