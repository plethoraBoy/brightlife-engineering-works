# Final report: real-time 3D building

Branch: `hotel-hero` (descendant of `render-3d-web`; `main` untouched).
Measured numbers live in `docs/PERFORMANCE.md`. Decisions D1-D12 in
`docs/DECISIONS.md`.

## Status per step

| Step | Status | Notes |
| --- | --- | --- |
| 0 Stack + machine inspection | DONE | Next.js 16.5, R3F/three/gsap already installed; RTX 3070 Ti 8 GB; Blender 4.5 portable. |
| 1 High-polygon source | PARTIAL | Measured 1,488,196 tris vs the 2-4 M budget. Detail pass applied (bevel segments, canopy subdiv, leaf cards, reveal liners, balusters). Building-only is ~748k, inside the LOD0 band. |
| 2 Baking | DONE (normal bake skipped) | GPU bakes: AO 380 s, lightmap 796 s, 36 diffuse bakes 140 s, 0 failures. Normal bake had no high/low pair after merge; shading is multiplied into diffuse because glTF has no lightmap slot. |
| 3 LOD GLBs | DONE | LOD0 601,534 tris / 5.01 MB, LOD1 150,037 / 2.68 MB, LOD2 39,990 / 1.56 MB (Draco + KTX2). Trees 42,121 / 15,008 / 5,192 tris. WebP fallback 4.27 MB. |
| 4 BuildingScene | DONE | Tiered GLB loading, HDRI PMREM environment, PBR material conversion, instanced tree LODs, frame probe, disposal. |
| 5 Adaptive quality | DONE | Steps down pixel ratio, shadows, post, LOD on >20 ms; steps back up after 5 s below 12 ms; loading warm-up guard. |
| 6 Hero integration | DONE | Building fills the hero's right side clear of the text; phone starts at LOD2. |
| 7 Tests + performance | DONE | Lint and production build pass, zero console errors, screenshots captured, numbers in `docs/PERFORMANCE.md`. |
| 8 Final report | DONE | This file. |

## Key files

- `src/three/BuildingScene.tsx` - GLB scene, materials, trees, probe.
- `src/three/HomeScene.tsx` - canvas, lighting, post stack, camera rig.
- `src/three/SiteCars.tsx` - procedural street cars.
- `src/components/home/HomeExperience.tsx` - adaptive tier manager, poster.
- `blender/build_building.py`, `make_lods.py`, `bake_maps.py` - offline pipeline.
- `public/3d/*.glb`, `public/hdri/*.hdr`, `public/draco/`, `public/ktx2/`.

## Measured result

1440 x 900: tier 0 held, 13.2 ms average frame (~76 fps), ~8.7 MB total
transfer on the dev server. 390 x 844: tier 4, 9.2 ms. Full table in
`docs/PERFORMANCE.md`.

## Is it photorealistic?

No, and it should not be claimed as such. This is a real-time PBR
visualization: baked AO/lighting, HDRI reflections, soft shadows, SSAO,
SMAA, bloom, clearcoat glass and procedural cars. It looks markedly more
real than the previous procedural model, but a browser cannot match
offline path-traced CGI. The main visible tells are card-based foliage up
close, procedurally simple cars, and the flat surrounding ground plane.

## Ranked weaknesses

1. ~4 s to the first 3D frame; the 4.5 MB LOD0 GLB arrives before the full
   scene appears.
2. Real phone performance unverified - no hardware available; the phone
   figures are a desktop GPU at a phone viewport.
3. Source detail is below the 2-4 M triangle budget (Step 1 PARTIAL) and
   there are no baked normal maps.
4. Trees are leaf cards; they read well at hero distance, flat up close.
5. Cars are primitives with good paint - credible at distance, not
   close-up.
6. The site context is a ground plane plus HDRI; no surrounding city.
7. GPU memory with KTX2 textures was not profiled.
8. The WebP fallback path exists but was not exercised in a failing
   browser.

## What was not done

- No manufacturer-exact or real-project claims; the model stays
  illustrative.
- No web images used as building renders.
- The hotel model experiment was removed at the user's request; the
  commit remains in history (`294883e`).
