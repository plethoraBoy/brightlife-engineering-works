"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import type { SystemId } from "@/lib/content";
import {
  AutomationFloor,
  ElectricalFloor,
  FireFloor,
  FloorFrame,
  FLOOR_COUNT,
  FLOOR_HEIGHT,
  Hotspot,
  MepFloor,
  NetworkFloor,
  SecurityFloor,
  TracePath,
  type BuildingMode,
  type SelectHandler,
} from "./BuildingModel";
import { damp, sceneState, smoothstep } from "./sceneState";

/*
 * Blender-authored building (GLB): solid architecture, photographic CC0
 * PBR textures, furniture and key equipment, exported with per-floor
 * groups (floor_0..floor_5, roof, basement, site) so exploded / x-ray /
 * isolation modes animate the same hierarchy as the procedural fallback.
 * Procedural engineering system layers are overlaid in web coordinates
 * (identical 16m x 11m grid, floor height 3.2) for per-system isolation.
 */

const MODEL_URL = "/models/brightlife-building.glb";

const MODE_SYSTEM: Partial<Record<BuildingMode, SystemId>> = {
  electrical: "electrical",
  security: "security",
  network: "network",
  fire: "fire",
  automation: "automation",
  mep: "mep",
  underground: "mep",
};

const WALL_MATS = new Set(["PlasterExt", "PlasterInt", "GreyPlaster"]);
const SLAB_MATS = new Set(["Concrete"]);
const GROUND_MATS = new Set(["FarField", "ConcreteFloor"]);
const GLASS_MATS = new Set(["GlassArch"]);

interface BlenderBuildingProps {
  active: SystemId | null;
  focusedFloor: number | null;
  exploded: boolean;
  quality: "low" | "high";
  onSelect: SelectHandler;
  mode?: BuildingMode;
  evening?: boolean;
}

export function BlenderBuilding({
  active,
  focusedFloor,
  exploded,
  quality,
  onSelect,
  mode = "complete",
}: BlenderBuildingProps) {
  const gl = useThree((state) => state.gl);
  const { scene } = useLoader(GLTFLoader, MODEL_URL, (loader) => {
    const draco = new DRACOLoader().setDecoderPath("/draco/");
    const ktx2 = new KTX2Loader().setTranscoderPath("/ktx2/").detectSupport(gl);
    loader.setDRACOLoader(draco);
    loader.setKTX2Loader(ktx2);
  });
  const overlayRefs = useRef<(THREE.Group | null)[]>([]);
  const effectiveActive = MODE_SYSTEM[mode] ?? active;
  const explodedEff = exploded || mode === "exploded";
  const showBasement = mode === "underground" || explodedEff;

  const prepared = useMemo(() => {
    const root = scene.clone(true);
    const floors = new Map<string, THREE.Group>();
    const wallMats = new Set<THREE.MeshStandardMaterial>();
    const slabMats = new Set<THREE.MeshStandardMaterial>();
    const glassMats = new Set<THREE.MeshStandardMaterial>();
    const groundMats = new Set<THREE.MeshStandardMaterial>();
    const allMats = new Set<THREE.MeshStandardMaterial>();
    const cloneCache = new Map<THREE.Material, THREE.Material>();

    const cloneMat = (m: THREE.Material) => {
      const cached = cloneCache.get(m);
      if (cached) return cached;
      const c = m.clone();
      cloneCache.set(m, c);
      return c;
    };

    root.traverse((obj) => {
      // glTF plain nodes load as Object3D, not Group — match by name.
      if (/^(floor_\d|roof|basement|site)$/.test(obj.name)) {
        floors.set(obj.name, obj as THREE.Group);
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = quality === "high";
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const cloned = mats.map((m) => {
          const c = cloneMat(m);
          if (c instanceof THREE.MeshStandardMaterial) {
            allMats.add(c);
            if (WALL_MATS.has(c.name)) {
              c.transparent = true;
              wallMats.add(c);
            } else if (SLAB_MATS.has(c.name)) {
              c.transparent = true;
              slabMats.add(c);
            } else if (GLASS_MATS.has(c.name)) {
              c.transparent = true;
              c.depthWrite = false;
              glassMats.add(c);
            } else if (GROUND_MATS.has(c.name)) {
              c.transparent = true;
              groundMats.add(c);
            }
          }
          return c;
        });
        obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      }
    });

    const baseY = new Map<string, number>();
    floors.forEach((g, name) => baseY.set(name, g.position.y));
    return { root, floors, baseY, wallMats, slabMats, glassMats, groundMats, allMats };
  }, [scene, quality]);

  useEffect(() => {
    prepared.allMats.forEach((m) => {
      m.wireframe = mode === "wireframe";
      m.needsUpdate = true;
    });
  }, [mode, prepared]);

  useFrame((_, dt) => {
    const auto =
      smoothstep(sceneState.progress, 0.43, 0.53) *
      (1 - smoothstep(sceneState.progress, 0.63, 0.72));
    const amount = Math.max(explodedEff ? 1 : 0, auto);

    prepared.floors.forEach((g, name) => {
      if (name.startsWith("floor_")) {
        const i = Number(name.slice(6));
        g.position.y = (prepared.baseY.get(name) ?? i * FLOOR_HEIGHT) + i * 2.45 * amount;
      } else if (name === "roof") {
        g.position.y = (prepared.baseY.get(name) ?? FLOOR_COUNT * FLOOR_HEIGHT) + FLOOR_COUNT * 2.45 * amount;
      } else if (name === "basement") {
        g.visible = showBasement;
        const target = explodedEff ? -3.4 : -0.35;
        g.position.y = damp(g.position.y, target, 3.2, dt);
      }
    });

    overlayRefs.current.forEach((g, i) => {
      if (g) g.position.y = i * FLOOR_HEIGHT + i * 2.45 * amount;
    });

    const storyFade = sceneState.scrollActive
      ? 1 - smoothstep(sceneState.progress, 0.08, 0.28) * 0.85
      : 1;
    let wallTarget = 1;
    if (mode === "xray") wallTarget = 0.08;
    else if (mode === "cutaway") wallTarget = 0.05;
    else if (mode === "transparent") wallTarget = 0.15;
    else if (mode === "structural") wallTarget = 0.4;
    else if (mode === "wireframe") wallTarget = 0.3;
    else if (
      mode === "electrical" ||
      mode === "security" ||
      mode === "network" ||
      mode === "fire" ||
      mode === "automation" ||
      mode === "mep"
    )
      wallTarget = 0.45;
    wallTarget *= storyFade;

    prepared.wallMats.forEach((m) => {
      m.opacity = damp(m.opacity, wallTarget, 3, dt);
      m.depthWrite = m.opacity > 0.6;
    });
    prepared.slabMats.forEach((m) => {
      const t = mode === "structural" || mode === "xray" ? 0.35 : 1;
      m.opacity = damp(m.opacity, t, 2.4, dt);
      m.depthWrite = m.opacity > 0.6;
    });
    prepared.glassMats.forEach((m) => {
      let t = 0.46;
      if (mode === "xray") t = 0.06;
      else if (mode === "cutaway") t = 0.04;
      else if (mode === "transparent") t = 0.1;
      else if (mode === "wireframe") t = 0.15;
      else if (mode === "structural") t = 0.3;
      else if (effectiveActive) t = 0.22;
      t *= sceneState.scrollActive
        ? 1 - smoothstep(sceneState.progress, 0.08, 0.28) * 0.65
        : 1;
      m.opacity = damp(m.opacity, t, 2.6, dt);
    });
    const groundTarget = mode === "underground" || mode === "xray" ? 0.22 : 1;
    prepared.groundMats.forEach((m) => {
      m.opacity = damp(m.opacity, groundTarget, 3, dt);
      m.depthWrite = m.opacity > 0.6;
    });
  });

  return (
    <group>
      <primitive object={prepared.root} />
      {Array.from({ length: FLOOR_COUNT }, (_, i) => (
        <group
          key={i}
          ref={(g) => {
            overlayRefs.current[i] = g;
          }}
          position={[0, i * FLOOR_HEIGHT, 0]}
        >
          <ElectricalFloor index={i} active={effectiveActive} quality={quality} />
          <SecurityFloor index={i} active={effectiveActive} quality={quality} />
          <NetworkFloor index={i} active={effectiveActive} quality={quality} />
          <FireFloor index={i} active={effectiveActive} quality={quality} />
          <AutomationFloor index={i} active={effectiveActive} quality={quality} />
          <MepFloor active={effectiveActive} quality={quality} />
          {focusedFloor === i && <FloorFrame />}
        </group>
      ))}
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
