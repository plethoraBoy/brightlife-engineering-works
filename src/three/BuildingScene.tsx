"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { SystemId } from "@/lib/content";
import {
  FLOOR_COUNT,
  FLOOR_HEIGHT,
  type BuildingMode,
} from "./BuildingModel";
import { damp, sceneState, smoothstep } from "./sceneState";

/*
 * Step 4/5 scene: Blender GLB building by quality tier (LOD0/1/2), CC0 HDRI
 * environment (PMREM), MeshPhysicalMaterial conversion, instanced tree LODs
 * switched by camera distance, and a 120-frame avg probe feeding adaptive
 * quality in the parent. Baked AO/lightmap shading lives in the GLB diffuse
 * maps (see blender/bake_maps.py); no aoMap is bound twice.
 */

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

/** Blender tree positions (x, web-z, scale) — Blender (x, y) maps to web (x, -y). */
const TREE_PLACEMENTS: [number, number, number][] = [
  [-10.5, 4.5, 2.2],
  [-11.3, -2.6, 1.9],
  [10.6, 5.6, 2.1],
  [11.4, 3.5, 2.4],
  [-9.6, 9.2, 1.7],
  [9.7, 9.7, 1.8],
];
const TREE_YAWS = [0, 0.7, 1.9, 0.4, 2.6, 1.2];

interface BuildingSceneProps {
  active: SystemId | null;
  exploded: boolean;
  quality: "low" | "high";
  mode?: BuildingMode;
  tier: number;
  onFrameTime?: (ms: number) => void;
}

export function BuildingScene({
  active,
  exploded,
  quality,
  mode = "complete",
  tier,
  onFrameTime,
}: BuildingSceneProps) {
  const gl = useThree((s) => s.gl);
  const scene3d = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const probe = useRef({ acc: 0, frames: 0 });
  const [treeLod, setTreeLod] = useState(0);

  const lodLevel = tier >= 5 ? 2 : tier === 4 ? 1 : 0;
  const shadowsOn = tier < 2 && quality === "high";

  const makeLoader = useMemo(() => {
    return (loader: GLTFLoader) => {
      const draco = new DRACOLoader().setDecoderPath("/draco/");
      const ktx2 = new KTX2Loader().setTranscoderPath("/ktx2/").detectSupport(gl);
      loader.setDRACOLoader(draco);
      loader.setKTX2Loader(ktx2);
    };
  }, [gl]);

  const building = useLoader(GLTFLoader, `/3d/building_lod${lodLevel}.glb`, makeLoader);
  const hotel = useLoader(GLTFLoader, "/3d/hotel.glb", makeLoader);
  const treeScenes = useLoader(
    GLTFLoader,
    ["/3d/tree_lod0.glb", "/3d/tree_lod1.glb", "/3d/tree_lod2.glb"],
    makeLoader,
  );
  const hdrTex = useLoader(RGBELoader, "/hdri/kloppenheim_06_puresky.hdr");

  /* HDRI environment (PMREM) for lighting + reflections. */
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromEquirectangular(hdrTex);
    // Intentional: environment is scene-level state, not React state.
    // eslint-disable-next-line react-hooks/immutability
    scene3d.environment = rt.texture;
    scene3d.environmentIntensity = 0.5;
    return () => {
      if (scene3d.environment === rt.texture) scene3d.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, hdrTex, scene3d]);

  const effectiveActive = MODE_SYSTEM[mode] ?? active;
  const explodedEff = exploded || mode === "exploded";
  const showBasement = mode === "underground" || explodedEff;

  const prepared = useMemo(() => {
    const root = building.scene.clone(true);
    const floors = new Map<string, THREE.Group>();
    const wallMats = new Set<THREE.MeshStandardMaterial>();
    const slabMats = new Set<THREE.MeshStandardMaterial>();
    const glassSet = new Set<THREE.MeshStandardMaterial>();
    const groundMats = new Set<THREE.MeshStandardMaterial>();
    const allMats = new Set<THREE.MeshStandardMaterial>();
    const cloneCache = new Map<THREE.Material, THREE.Material>();

    const cloneMat = (m: THREE.Material) => {
      const cached = cloneCache.get(m);
      if (cached) return cached;
      let c: THREE.Material = m.clone();
      if (m instanceof THREE.MeshPhysicalMaterial) {
        const pc = m.clone() as THREE.MeshPhysicalMaterial;
        c = pc;
        pc.envMapIntensity = GLASS_MATS.has(m.name) ? 1.2 : 0.65;
        allMats.add(pc);
        if (WALL_MATS.has(m.name)) {
          pc.transparent = true;
          wallMats.add(pc);
        } else if (SLAB_MATS.has(m.name)) {
          pc.transparent = true;
          slabMats.add(pc);
        } else if (GLASS_MATS.has(m.name)) {
          pc.transparent = true;
          pc.depthWrite = false;
          glassSet.add(pc);
        } else if (GROUND_MATS.has(m.name)) {
          pc.transparent = true;
          groundMats.add(pc);
        }
      } else if (m instanceof THREE.MeshStandardMaterial) {
        // MeshPhysicalMaterial.copy() from a MeshStandardMaterial source reads
        // undefined physical-only vectors and throws; assign fields directly.
        const phys = new THREE.MeshPhysicalMaterial();
        phys.name = m.name;
        phys.color.copy(m.color);
        phys.map = m.map;
        phys.roughnessMap = m.roughnessMap;
        phys.metalnessMap = m.metalnessMap;
        phys.normalMap = m.normalMap;
        phys.normalScale.copy(m.normalScale);
        phys.bumpMap = m.bumpMap;
        phys.bumpScale = m.bumpScale;
        phys.emissiveMap = m.emissiveMap;
        phys.emissive.copy(m.emissive);
        phys.emissiveIntensity = m.emissiveIntensity;
        phys.roughness = m.roughness;
        phys.metalness = m.metalness;
        phys.opacity = m.opacity;
        phys.transparent = m.transparent;
        phys.alphaTest = m.alphaTest;
        phys.side = m.side;
        phys.depthWrite = m.depthWrite;
        phys.envMapIntensity = GLASS_MATS.has(m.name) ? 1.2 : 0.65;
        c = phys;
        allMats.add(phys);
        if (WALL_MATS.has(m.name)) {
          phys.transparent = true;
          wallMats.add(phys);
        } else if (SLAB_MATS.has(m.name)) {
          phys.transparent = true;
          slabMats.add(phys);
        } else if (GLASS_MATS.has(m.name)) {
          phys.transparent = true;
          phys.depthWrite = false;
          glassSet.add(phys);
        } else if (GROUND_MATS.has(m.name)) {
          phys.transparent = true;
          groundMats.add(phys);
        }
      }
      cloneCache.set(m, c);
      return c;
    };

    root.traverse((obj) => {
      // The hotel model replaces the scripted building; keep only the site.
      if (/^(floor_\d+|roof|basement)(\.\d+)?$/.test(obj.name)) obj.visible = false;
      if (/^(floor_\d+|roof|basement|site)(\.\d+)?$/.test(obj.name)) {
        floors.set(obj.name.replace(/\.\d+$/, ""), obj as THREE.Group);
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = shadowsOn;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const cloned = mats.map(cloneMat);
        obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      }
    });

    const baseY = new Map<string, number>();
    floors.forEach((g, name) => baseY.set(name, g.position.y));
    return { root, floors, baseY, wallMats, slabMats, glassMats: glassSet, groundMats, allMats };
  }, [building, shadowsOn]);

  /* Hotel GLB materials: clone once so disposal is safe, keep glTF PBR. */
  const hotelPrepared = useMemo(() => {
    const root = hotel.scene.clone(true);
    const mats = new Set<THREE.MeshStandardMaterial>();
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = shadowsOn;
      obj.receiveShadow = true;
      const source = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = source.map((m) => {
        const c = m.clone() as THREE.MeshStandardMaterial;
        c.envMapIntensity = 0.7;
        mats.add(c);
        return c;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    });
    return { root, mats };
  }, [hotel, shadowsOn]);

  /* Instanced trees per LOD (merged by material, one InstancedMesh each). */
  const treeSets = useMemo(() => {
    const dummy = new THREE.Object3D();
    return treeScenes.map((ts) => {
      const byMat = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
      ts.scene.updateMatrixWorld(true);
      ts.scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const mat = mats[0] as THREE.Material;
        const key = mat.name || "mat";
        const entry = byMat.get(key) ?? { mat: mat.clone(), geos: [] };
        const geo = obj.geometry.clone().applyMatrix4(obj.matrixWorld);
        entry.geos.push(geo);
        byMat.set(key, entry);
      });
      const meshes: THREE.InstancedMesh[] = [];
      byMat.forEach(({ mat, geos }) => {
        const merged = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!merged) return;
        const im = new THREE.InstancedMesh(merged, mat, TREE_PLACEMENTS.length);
        TREE_PLACEMENTS.forEach(([x, z, s], i) => {
          dummy.position.set(x, 0, z);
          dummy.rotation.set(0, TREE_YAWS[i % TREE_YAWS.length], 0);
          // Exported tree geometry is baked at scale 2.2 (tree3); use relative scale.
          dummy.scale.setScalar(s / 2.2);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = shadowsOn;
        im.receiveShadow = true;
        meshes.push(im);
      });
      return meshes;
    });
  }, [treeScenes, shadowsOn]);

  useEffect(() => {
    prepared.allMats.forEach((m) => {
      m.wireframe = mode === "wireframe";
      m.needsUpdate = true;
    });
  }, [mode, prepared]);

  /* Dispose cloned materials + instanced tree resources on unmount.
     Shared GLTF cache geometries are intentionally not disposed. */
  useEffect(() => {
    return () => {
      prepared.allMats.forEach((m) => {
        Object.values(m).forEach((v) => {
          if (v instanceof THREE.Texture) v.dispose();
        });
        m.dispose();
      });
      treeSets.flat().forEach((im) => {
        im.geometry.dispose();
        (im.material as THREE.Material).dispose();
      });
      hotelPrepared.mats.forEach((m) => m.dispose());
    };
  }, [prepared, treeSets, hotelPrepared]);

  useFrame((_, dt) => {
    /* Frame-time probe (120-frame average) for adaptive quality. */
    const p = probe.current;
    p.acc += dt * 1000;
    p.frames += 1;
    if (p.frames >= 120) {
      onFrameTime?.(p.acc / p.frames);
      p.acc = 0;
      p.frames = 0;
      const dist = Math.hypot(camera.position.x, camera.position.z);
      const next = dist > 62 ? 2 : dist > 40 ? 1 : 0;
      setTreeLod((cur) => (cur === next ? cur : next));
    }

    const auto =
      smoothstep(sceneState.progress, 0.43, 0.53) *
      (1 - smoothstep(sceneState.progress, 0.63, 0.72));
    const amount = Math.max(explodedEff ? 1 : 0, auto);

    prepared.floors.forEach((g, name) => {
      if (name.startsWith("floor_")) {
        const i = Number(name.slice(6));
        g.position.y = (prepared.baseY.get(name) ?? i * FLOOR_HEIGHT) + i * 2.45 * amount;
      } else if (name === "roof") {
        g.position.y =
          (prepared.baseY.get(name) ?? FLOOR_COUNT * FLOOR_HEIGHT) + FLOOR_COUNT * 2.45 * amount;
      } else if (name === "basement") {
        g.visible = showBasement;
        const target = explodedEff ? -3.4 : -0.35;
        g.position.y = damp(g.position.y, target, 3.2, dt);
      }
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
    else if (effectiveActive) wallTarget = 0.45;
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
      <primitive object={hotelPrepared.root} />
      {treeSets.map((meshes, i) => (
        <group key={i} visible={treeLod === i}>
          {meshes.map((im, j) => (
            <primitive key={j} object={im} />
          ))}
        </group>
      ))}
    </group>
  );
}
