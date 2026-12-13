# Final report: real-time 3D building + autonomous engineering pipeline

Branch: `main` (all feature branches merged and deleted).
Measured numbers live in `docs/PERFORMANCE.md`. Decisions D1-D15 in
`docs/DECISIONS.md`.

## Architecture (final technology division)

| Layer | Technology | Responsibility |
| --- | --- | --- |
| RUST | Sculta geometry engine (0.4.6) | Procedural polyhedral geometry, booleans, bevels, watertight validation, GLB export |
| SCULTA-PIPE | `sculta/components/<disc>/*.sculta` | 42 engineering component definitions across 6 disciplines |
| PYTHON | `blender/scripts/` (17 modules) | Automation & orchestration: import, validate, materials, UV, bake, render, export |
| BLENDER | 4.5 / 5.1 headless (Cycles, OPTIX GPU) | Architecture, materials, AO/lightmap baking, photoreal rendering, GLB export |
| TYPESCRIPT | Next.js 16, React 19, three 0.187, R3F 9.8 | Website application, scene loading, camera, interaction, quality tiers |
| THREE.JS / R3F | `src/three/` | Interactive real-time 3D experience, adaptive tiers, LOD, post-processing |

## Status per mission step

| Step | Status | Notes |
| --- | --- | --- |
| 0 Stack + machine audit | DONE | Next.js 16.5, R3F/three/gsap installed; RTX 3070 Ti 8 GB; Blender 4.5 + 5.1; Sculta 0.4.6 (npx) |
| 1 High-polygon source | PARTIAL | 1,488,196 tris vs 2-4 M budget. Detail pass applied. Building-only ~748k tris. |
| 2 Baking | DONE (normal bake skipped) | GPU bakes: AO 380 s, lightmap 796 s, diffuse 140 s, 0 failures. Normal bake BLOCKED (no high/low pair). |
| 3 LOD GLBs | DONE (regenerated) | LOD0 748,912 tris / 8.61 MB; LOD1 149,729 / 3.59 MB; LOD2 50,824 / 1.35 MB (Draco+KTX2, photographic maps). Legacy baked LODs had near-black diffuse atlases from a shared-atlas bake; see `blender/bake_maps.py`. |
| 4 BuildingScene | DONE | Tiered GLB loading, HDRI PMREM, PBR conversion, instanced trees, frame probe, disposal. |
| 5 Adaptive quality | DONE | Pixel ratio/shadows/post/LOD step-down; 6s warm-up guard; 20ms down / 12ms up. |
| 6 Hero integration | DONE | Building fills hero right-of-text; phone starts at LOD2. |
| 7 Tests + performance | DONE | Lint + build pass; zero console errors; measured FPS in PERFORMANCE.md. |
| 8 Final report | DONE | This file. |
| 9 Sculta component library | DONE | 42 components / 6 disciplines, exported as structurally valid GLBs, integrated into Three.js scene. |
| 10 Python Blender pipeline | DONE | 17 modules, run_pipeline.py orchestrator; import/validate/materials/UV/scene subset verified in Blender 5.3 headless. |
| 11 CI / quality pipeline | DONE | .github/workflows/quality.yml (lint, build, Playwright QA, glTF validation). |
| 12 Agent skills | DONE | 8 SKILL.md files covering the full stack. |

## Key files

- `blender/run_pipeline.py` - top-level pipeline orchestrator
- `blender/scripts/*.py` - 17 reusable pipeline modules
- `sculta/components/*/*.sculta` - 42 Sculta-Pipe component definitions
- `public/3d/sculta/*/*.glb` - 42 exported GLBs validated structurally by `npm run validate:glb`
- `src/three/scultaComponents.ts` - component registry (dimensions + GLB paths)
- `src/three/ScultaMesh.tsx` - Sculta GLB loader (mm->m scaling, shadows, active emissive)
- `src/three/BuildingModel.tsx` - Sculta components integrated into all 6 system overlays
- `src/three/BuildingScene.tsx`, `HomeScene.tsx`, `HomeExperience.tsx` - R3F scene
- `docs/DECISIONS.md` - D1-D15 decisions
- `docs/PERFORMANCE.md` - measured performance
- `.github/workflows/quality.yml` - CI pipeline

## Measured result

1440 x 900 production QA: tier 0 held at the 60 fps vsync cap (16.7 ms probe), first 3D frame ~5.2 s.
390 x 844: tier 5, vsync cap, first frame ~4.3 s. Full table in `docs/PERFORMANCE.md`.

## Is it photorealistic?

No, and it should not be claimed as such. This is a real-time PBR visualization:
baked AO/lighting, HDRI reflections, soft shadows, N8AO, SMAA, bloom, clearcoat
glass, Sculta-engineered components. A browser cannot match offline path-traced
CGI. The model stays illustrative — not manufacturer-exact, not a real customer
project.

## Ranked weaknesses

1. ~5.2 s to first 3D frame in production QA (8.61 MB LOD0 GLB; poster shows meanwhile).
2. Real phone performance unverified (desktop GPU at phone viewport).
3. Source detail below 2-4 M triangle budget (Step 1 PARTIAL); no baked normal maps.
4. Trees are leaf cards (flat up close).
5. Sculta components credible at distance, not close-up (primitive-based geometry).
6. Site context is ground plane + HDRI; no surrounding city.
7. GPU memory with KTX2 not profiled.
8. Local GLB validation is structural; full Khronos semantic validation still belongs in CI.

## What was not done

- No manufacturer-exact or real-project claims.
- No web images used as building renders.
- Blender NOT replaced by Sculta (Blender remains the bake/render environment).
- Sculta NOT rewritten in Python; Blender automation NOT migrated to Rust.
- Website NOT migrated to another framework.
- Existing routes, contact details, SEO preserved.
