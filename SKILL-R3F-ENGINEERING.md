# Skill: React Three Fiber Engineering — Brightlife Engineering Works

Purpose: Build and maintain the interactive real-time 3D building experience
in Next.js 16 + React 19 + three 0.187 + @react-three/fiber 9.8.

## Core files

- `src/three/HomeScene.tsx` — canvas, lights, post stack (N8AO + Bloom + SMAA),
  camera rig, floor/system overlays, adaptive quality.
- `src/three/BuildingScene.tsx` — tiered GLB loading (LOD0/1/2), HDRI PMREM env,
  PBR material conversion, instanced tree LODs, frame-time probe, disposal.
- `src/three/ScultaMesh.tsx` + `scultaComponents.ts` — Sculta engineering
  component registry (42 components) + GLB loader with mm->m scaling.
- `src/three/BuildingModel.tsx` — procedural floor overlays, system traces,
  hotspots, interior, site context (trees, cars, road, wall).
- `src/three/SiteCars.tsx` — Sculta-authored street cars.
- `src/three/sceneState.ts` — scroll progress, quality, reduced motion.
- `src/components/home/HomeExperience.tsx` — adaptive tier manager, poster,
  scroll story (GSAP ScrollTrigger), tour, controls.

## Adaptive quality (tier 0..5)

- tier 0: LOD0, DPR 2, shadows 4096, full post (N8AO+Bloom+SMAA)
- tier 1-3: step down DPR/shadows/post
- tier 4: LOD1, DPR 1, shadows off
- tier 5: LOD2, all post off
- 6s warm-up guard ignores GLB decode hitches; 20ms down / 12ms up hysteresis.

## Modes (preserved)

complete, architectural, structural, electrical, security, network, fire,
automation, mep, underground, wireframe, transparent, xray, cutaway, exploded.

## Coordinate convention (must match Blender)

- Web: x = width, z = depth (front facade at +Z), y = up.
- Building grid: 16m x 11m, floor height 3.2m, 6 floors + roof + basement.

## Sculta integration

- Components load from `public/3d/sculta/<disc>/<name>.glb` (mm units).
- `ScultaMesh` scales 0.001 (mm->m), applies shadows + active emissive accent.
- Never manufacturer-exact; illustrative engineering geometry.

## Validation

- `npm run lint` clean; `npm run build` passes.
- Zero console errors on load; GLBs load (Draco+KTX2 primary, WebP fallback).
- LOD switching by camera distance; tier steps down under load.
- Reduced motion disables scroll camera + tree sway.

## Never do

- Do not replace the existing Next.js/R3F architecture.
- Do not add fake system visualizations; every hotspot/trace maps to content.ts.
- Do not claim photorealism; measured real-time PBR visualization only.
