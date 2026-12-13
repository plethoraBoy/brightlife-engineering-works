# Final report — BrightLife Engineering Works 3D transformation

Repository: https://github.com/plethoraBoy/brightlife-engineering-works
Branch: `main` (all feature branches merged and deleted; `main` only ever
advanced by explicit merge/commit/push steps).

## 1. Repository architecture (before → after)

Before: Next.js 16 App Router marketing site with an R3F procedural building,
a legacy single GLB (`public/models/brightlife-building.glb`), monolithic
Blender scripts, and no Sculta integration or automated quality gates.

After (unchanged framework, layered production pipeline):

- **RUST / Sculta 0.4.6** — parametric engineering geometry (`sculta/components/`, 42 definitions)
- **SCULTA-PIPE** — strict, watertight component scripts per discipline
- **PYTHON** — `blender/scripts/` (17 modules) + `blender/run_pipeline.py`
- **BLENDER** (4.5 builder / 5.1–5.3 headless fleet, Cycles GPU) — architecture, PBR, Cycles stills, GLB export, LOD decimation
- **TYPESCRIPT** — Next.js 16.5 / React 19 / three 0.187 / R3F 9.8 website
- **THREE.JS** — tiered LOD0/1/2 scene, HDRI sky/env, N8AO+Bloom+SMAA, adaptive quality tiers 0–5

## 2. Main problems discovered

1. **Near-black building** — legacy baked diffuse atlases were almost black: `bake_maps.py` baked one shared AO/lightmap atlas from every mesh (Smart UV islands overwrite each other), then multiplied it into diffuse. Extracted PlasterExt/Concrete/FarField textures proved it. Fixed at the root (multiply disabled; per-object baking in the new pipeline) and regenerated LODs from photographic maps.
2. **GLB conversion crash** — `MeshPhysicalMaterial.copy()` on standard materials threw (missing clearcoat/sheen/attenuation/specular props), silently falling back to the old procedural model. Fixed with seeded props + three's own `copy()`.
3. **Deprecated three APIs** — `PCFSoftShadowMap` removed in r187, `RGBELoader` deprecated, duplicate KTX2 loaders. Fixed (PCF + radius, `HDRLoader`, shared decoders).
4. **SSAO required a normal pass** (console error, broken frame) → replaced with N8AO.
5. **QA gaps** — no repeatable GLB validation, no accessibility gate, CI referenced an uninstalled Playwright and invalid server-start syntax. All fixed.
6. **Mobile hero overlap** — idle readout/meta-line collided with the system rail at ≤560px. Fixed in CSS.
7. **Missing favicon** — `/favicon.ico` 404 on every load. Fixed via metadata icons (existing logo).

## 3. Design changes implemented

- Photographic HDRI sky (soft-focus) instead of flat cream; far ground disc so the HDRI lower hemisphere does not read as a black void.
- Recalibrated lighting for correct photographic albedo (moderate exposure/fill, reduced N8AO/contact-shadow darkening).
- Stronger mobile hero backing gradient; idle readout and meta-line hidden on small screens.
- Installed-equipment inspector in the 3D readout (real `componentLibrary` data: name, location, purpose), labelled illustrative.

## 4. Blender modeling / sculpting workflows used

- Scripted hard-surface build (`blender/build_building.py`): bevel/weighted-normal/displacement modifiers applied before export, joined per (floor, material), collections Structure/Glazing/Balconies/MEP/Site/Trees.
- Sculpt Mode **evaluated, not used**: manual/GUI organic workflow; canopies are deterministic displaced spheres + alpha leaf cards. Sculpting must not substitute for engineering accuracy.
- Geometry Nodes **evaluated, deferred**: Python modifiers already generate repeats deterministically; GN rewrite would risk the web-relied floor hierarchy.
- Cycles test render verified from `source.blend` (960×600, 32 samples, ~12 s CPU): correct beige facade, balconies, trees, neighbouring context.

## 5. CAD and procedural modeling tools used

- **Sculta (Rust, GPL-3.0)** — 42 watertight components across electrical/security/network/fire/automation/MEP, millimetre dimensions, strict evaluation, GLB export. Integrated into the web scene via `src/three/scultaComponents.ts` + `ScultaMesh`.
- **text-to-cad (MIT, build123d/OpenCASCADE)** — evaluated and deferred: STEP-grade kernel unnecessary for manufacturer-neutral illustrative components; revisit for sheet-metal/FEA-grade parts. See `docs/TOOL_RESEARCH.md`.
- Blender CAD-style precision (dimensions, booleans, bevels) retained for the building itself.

## 6. 3D assets created

- Regenerated building LODs from current source (photographic CC0 maps):
  LOD0 748,912 tris / 8,611,372 B · LOD1 149,729 / 3,593,788 B (512px) · LOD2 50,824 / 1,346,224 B (256px), Draco+KTX2, floor hierarchy preserved.
- 42 Sculta component GLBs (424,108 B total) + Sculta street car (84 KB).
- Tree LODs (42,121 / 15,008 / 5,192 tris), CC0 HDRI (1k), poster and system stills under `public/renders/`.

## 7. 3D interactions implemented (all verified in QA)

Orbit/pan/zoom (pointer, pinch, wheel, keyboard), camera reset, scroll
storytelling (GSAP ScrollTrigger, 6 scenes), system isolation (6 disciplines
+ hotspots + traces + equipment inspector), floor selection (G,01–05,R),
view modes (complete/architectural/structural/per-system/underground/
wireframe/transparent/x-ray/cutaway/exploded), guided tour, room presets,
bounded walkthrough, day/evening, tree wind sway (off for reduced motion),
adaptive quality tiers with warm-up guard. QA clicks every system, floor,
mode select, evening toggle and reset — all verified observable.

## 8. Website routes transformed

`/` (3D hero + story + disciplines/process/FAQ/coverage/field sections),
`/electrical`, `/services` (specimen laboratory), `/contact` (validated form
with `mailto:` handoff; Firestore key returns 403 — see §12). Navigation,
SEO metadata, JSON-LD, sitemap/robots preserved and verified (all routes 200).

## 9. Dependencies added / removed / upgraded

Added (dev): `playwright@1.66.0`, `axe-core@^4.14.1`. Tooling via pinned npx:
`@gltf-transform/cli@4.5.1`, `sculta-3d@0.4.6`, KTX-Software (`toktx`/`ktx`).
Runtime stack unchanged (Next 16.5, React 19, three 0.187, R3F 9.8, drei,
gsap, framer-motion, lenis, firebase retained but unused by the mailto form).
Nothing removed; no competing renderer added (Babylon/PlayCanvas/etc.
evaluated and rejected — `docs/TOOL_RESEARCH.md`).

## 10. Performance optimizations

Tiered LODs + Draco/KTX2 (512/256px texture caps on LOD1/2), instanced tree
LODs by camera distance, poster-first loading, adaptive DPR/shadows/post/LOD
tiers, shared Draco/KTX2 decoders, disposed clones. Measured production QA:
desktop tier 0 vsync-capped 16.7 ms (first frame ~5.2 s), mobile-viewport
tier 5 (first frame ~4.1 s). Lighthouse (lab, throttled): Performance 69
(TBT-bound), Accessibility 100, Best Practices 100, SEO 100, LCP 0.9 s, CLS 0.
Details: `docs/PERFORMANCE.md`.

## 11. Build and testing results (actual, this machine)

- `npm run lint` — clean. `npm run build` — passes (all routes prerendered).
- `npm run validate:glb` — all 50 GLBs + 42 registry paths pass (structure, KTX2/WebP magic).
- Khronos validation (glTF Transform 4.5.1) — all 50 pass with documented KTX2/Draco/tangent ignores.
- Blender 5.3 headless pipeline subset — 42 Sculta imports validated, materials/UV assigned, blend assembled (3,980 view-layer objects), exit 0. Cycles test render inspected.
- `npm run qa:web` (Playwright + axe) — desktop/mobile tiers, all routes 200, zero console errors, zero axe violations, all hero interactions verified.
- Screenshots inspected: `docs/screenshots/qa-hero-1440.png`, `qa-hero-390.png`.

## 12. Remaining external limitations (honest)

- **Not photorealistic** and not claimed as such: real-time PBR visualization; browser cannot match offline path-traced CGI.
- **Real phone hardware unverified** — mobile figures are a desktop GPU at a phone viewport.
- **Sentry not integrated** — requires an account/DSN (external/manual step).
- **Normal-map bake blocked** — no high/low pair after merge (bevel detail remains geometric); regenerated maps include authored normal/roughness textures.
- **Source detail PARTIAL** — 1,488,196 tris evaluated vs the 2–4M budget floor from the original brief.
- **Contact form** delivers via prefilled `mailto:` (Firestore 403); no server backend claimed.
- Legacy WebP GLB on disk still carries the old baked atlases and is not wired into the loader (poster is the fallback).

## 13. Files and folders changed (by area)

- `sculta/` — 42 component definitions + build script + README
- `blender/` — builder, bake fix, LOD derivation, `scripts/` pipeline (17 modules), `run_pipeline.py`
- `src/three/` — `BuildingScene`, `HomeScene`, `BuildingModel` (Sculta integration), `scultaComponents`, `ScultaMesh`, `SiteCars`, `sceneState`
- `src/components/home/` — experience, adaptive tiers, equipment inspector, responsive fixes
- `scripts/` — `validate-glb.mjs`, `qa-web.mjs`
- `public/3d/` — regenerated LOD0/1/2, trees, car, 42 Sculta GLBs; `public/hdri/`, `draco/`, `ktx2/`
- `docs/` — DECISIONS (D1–D15), PERFORMANCE, TOOL_RESEARCH, screenshots
- `.github/workflows/quality.yml`, `SKILL-*.md` (8 project skills), `package.json`

## 14. Git commits and deployment

Key commits on `main`: `80be888` Phase 1 Sculta library · `cab7ee7` Phase 2
Python pipeline + toolchain · `42967a5`/`0e22ee9` ScultaMesh fixes ·
`8b44193` quality gates · `3e36792` shared-atlas bake fix · `4b621b1`
regenerated photographic LODs + lighting recalibration · `e97df0a` blend
wiring + equipment inspector + axe QA. All pushed to `origin/main`.

Deployment: `npm install && npm run build && npm run start` (port 5173);
Vercel URL in README serves `main`. Pipeline reproduction:
`python blender/run_pipeline.py [--no-sculta|--no-bake|--no-render|--no-glb]`
(Blender via `BRIGHTLIFE_BLENDER` or PATH; Sculta via `npx sculta-3d`).
