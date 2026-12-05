# Decisions log (render-3d-web)

## Step 0 — Machine inventory (2026-12-06)
| Item | Value |
|---|---|
| OS | Windows (win32), PowerShell host |
| GPU | NVIDIA GeForce RTX 3070 Ti, 8192 MiB VRAM |
| Driver | 621.35 (nvidia-smi) |
| Free disk | C: 120.7 GB |
| RAM | 31.8 GB |
| Node.js | v24.22.1 |
| npm | 11.19.1 |
| Python | 3.15.2 (PIL not installed; Blender used for image ops) |
| Blender | 4.5.0 portable, user space (pre-installed previous run, verified present after restart) |
| Framework | Next.js 16.5.0 (App Router), React 19, three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7, gsap 3.15 — all already installed |
| Cycles backend | OPTIX (GPU verified previous run) |

Inspected: `package.json` (Next.js), `src/three/BlenderBuilding.tsx` (GLTFLoader + Draco + KTX2, floor-group animation), `src/three/BuildingModel.tsx` (procedural fallback + system overlays), `blender/build_building.py` (source model script), `public/models/brightlife-building.glb` (KTX2, 6.66MB).

## Decisions (auto-approved run; no questions asked)
- D1 (Step 1): No `brightlife_render.py` and no `/assets/source/` drawings exist. Extend the proven `blender/build_building.py` instead of rewriting. Keep the existing 16×11 m footprint (not the brief's example 18×12 m) because the website's system overlays, tour cameras and walkthrough bounds are all authored on that grid; changing footprint would break integration. Logged as a deviation.
- D2 (Step 2): Bake scope — AO + sun/sky lightmap baked on GPU and multiplied into diffuse; normal bake attempted from bevelled/unbevelled pairs, marked BLOCKED with exact error if it fails (per honesty rules, no fake maps).
- D3 (Step 3): Ship KTX2 LODs as primary (loader already wired + verified); WebP variant from the previous run remains in git history (commit 9107c7f) as fallback. LODs derived by decimation/simplify from the high-poly source with `--flatten false` to preserve floor hierarchy (flattening broke exploded view previously — caught by screenshot).
- D4 (Steps 1/3/6): Trees excluded from building LOD GLBs (`--omit-trees`); one tree model exported at 3 LODs and GPU-instanced in web at the script's six tree positions. Cars kept in building GLB (script-authored beveled models).
- D5 (Step 4/5): Reuse existing HomeScene camera rig (scroll story + orbit + reset + walkthrough) inside the new BuildingScene wrapper rather than replacing proven interaction code; adaptive quality tiers drive pixel ratio/shadows/post/LOD through props.
- D6 (Step 6): Hero composition kept as-is (editorial text left, building right-of-centre fills ~65–75% of hero width at 1440px — verified by screenshot in Step 7).
- D7 (Step 1): Source measured at 1,488,196 triangles (evaluated depsgraph incl. bevels/displacement) vs 2–4M budget floor → Step 1 PARTIAL. Boost pass applied (bevel segments 4, canopy subdiv 6, 140 leaf cards/tree, window reveal liners, denser balusters/grilles). Building-only (trees omitted) is ~650k tris, inside the Step 3 LOD0 target band, so no decimation is needed for LOD0; LOD1/LOD2 derived by simplify. Source .blend (37MB) saved on disk, gitignored.
