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
- D8 (Step 2): Bakes done on GPU (AO 380s, lightmap 796s, 36 diffuse bakes 140s, 0 failures). Normal bake BLOCKED: no high/low pair after merge (bevel detail remains geometric). Baked shading is multiplied into diffuse (glTF has no lightmap slot); per-material diffuse PNGs gitignored (embedded in GLB).
- D9 (Step 3): meshoptimizer simplify would not decimate this topology even unconstrained (stuck ~580k), so LOD1/LOD2 were derived with Blender Decimate on copies of the baked GLB (202k/52k pre-optimize). Decimated node names gained `.001` suffixes — web floor matcher allows optional suffix. Final measured: LOD0 601,534 tris 5.01MB, LOD1 150,037 tris 2.68MB, LOD2 39,990 tris 1.56MB, trees 42,121/15,008/5,192 tris, WebP fallback LOD0 4.27MB. Blender updated to 5.1.0 mid-step (user request); remaining exports used 5.1.
- D12 (branch): work resumed while the repo was on `hotel-hero` (a descendant of `render-3d-web` at Step 6). Continued on the checked-out branch instead of switching mid-session; `main` is untouched. The hotel commit (294883e) stays in history.
- D13 (user request): the hotel model was removed; the scripted building stays the hero. Realism pass: PCF soft shadows, SSAO+SMAA+Bloom+Vignette, anisotropic GLB textures, clearcoat/ior glazing, per-tree foliage tint, and three procedural street cars with clearcoat paint. Cars are generated geometry, not an external asset.
- D14 (quality): the adaptive tier ignores the first 6 s of frame samples so GLB decode and shader-compile hitches do not pin the tier down; steady-state thresholds stay 20 ms down / 12 ms up.
- D15 (Sculta): new geometry is authored with Sculta (sculta/car.sculta, exported to public/3d/car_sculta.glb) via `npx -y sculta-3d`; the Blender scripts stay because Sculta cannot bake AO/lightmaps or render photoreal stills, so it is the only path to regenerate the baked building. Sculta ships as CLI + WASM npm package + MCP server + agent skill.

## 2026-03-12 — Architectural Ledger redesign pass (this session)

- **Direction**: shifted from cream-heavy overlay presentation to a clearer "Architectural Ledger" editorial system (stone/ink/oxide), keeping Instrument Serif/Sans/Mono.
- **3D clarity fixes**: reduced HDRI background blur (`0.85 -> 0.18`) and increased background intensity (`0.75 -> 1.0`); pushed fog further back; reduced bloom/AO intensity; slightly increased exposure for clearer architectural read.
- **Hero overlays**: reduced cream gradient alpha so the building remains visible (addresses "excessive cream overlays / building obscured").
- **Information architecture**: added real routes for `/about`, `/projects`, `/security`, `/network`, `/fire`, `/automation`, `/mep` and expanded sitemap/nav/footer.
- **Honesty constraint**: no new Blender Cycles renders, no new PBR material downloads, and no screenshot QA run in this pass; documented in `docs/skills/SKILL-EXECUTION-MATRIX.md` and `docs/3d/MATERIAL-PROVENANCE.md`.

## 2026-03-12 (second pass) - Blender production, real textures and full browser QA

- **Blender/Cycles executed**: 10 reference renders at 1920x1080/96 samples on the RTX 3070 Ti via OptiX, with OIDN denoising. Verified GPU device selection from the render manifest.
- **Textures restored**: 13 external Poly Haven CC0 maps relinked from a stable project path; the two missing leaf textures regenerated procedurally (documented as project-authored). Saved to `blender/production/source-v2.blend`; `blender/source.blend` untouched.
- **Render corrections**: vegetation hidden for system inspection shots; evening preset now dims the HDRI so dusk lighting reads.
- **Browser QA**: `npm run qa:web` fully reworked and passing - 66 screenshots across 11 routes x 6 viewports, axe clean on every route, hero controls verified, contact form verified, all internal links 200.
- **Fix rationale**: contrast tokens were corrected for dark sections; new pages now import shared CSS and use `page-band--ink`; QA screenshot failures were traced to shared-browser degradation (fixed with per-viewport browsers + home rendered last) rather than page bugs.
- **Honest limit**: headless Chromium uses SwiftShader software WebGL, so browser FPS numbers are a software floor, not RTX performance. Real GPU browser measurement remains open.
