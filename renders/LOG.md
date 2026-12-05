# Render pipeline run log

Branch: `render-pipeline` (from `photoreal-blender-rebuild` @ d02d03a). Main untouched.

## Setup
- 2026-12-05T16:30+05:30 — Created branch `render-pipeline`; dirs `renders/test`, `renders/final`, `renders/web`, `assets`, `public/renders`.
- `docs/WEBSITE_BRIEF.md` MISSING → Stage 7 will be logged SKIPPED (per run instructions).
- `brightlife_render.py` MISSING → Stage 2 builds on existing `blender/build_building.py` (same authored model).
- `assets/source/` missing → no real drawings/BIM; existing scripted dimensions reused (floor height 3.2 m, 16×11 m footprint).

## Stage 0 — Machine
| Item | Value |
|---|---|
| OS | Windows (win32), PowerShell host |
| GPU | NVIDIA GeForce RTX 3070 Ti, 8192 MiB VRAM |
| Driver | 621.35 (nvidia-smi) |
| Free disk | C: 119.1 GB, F: 302.2 GB |
| RAM | 31.8 GB |
| Python | 3.15.2 |
| Node.js | v24.22.1 |
| ffmpeg | NOT FOUND (not required; Blender writes WebP/PNG directly) |
| Blender | 4.5.0 portable (user space, temp dir) |

- Cycles backend chosen: **OPTIX** (NVIDIA). VRAM is exactly 8 GiB (not under 8 GB) → final resolution stays 3840×2160 per Stage 5 spec.
- Gate check: GPU present → run continues.

## Stage 1 — Blender
- Blender 4.5.0 portable (user space, no sudo): `blender --version` OK; python-expr version → (4, 5, 0).
- Cycles GPU check (`blender/gpu_check.py`): COMPUTE_DEVICE_TYPE=OPTIX; devices: RTX 3070 Ti (CUDA, use=True), RTX 3070 Ti (OPTIX, use=True), i5-12400F CPU (use=False after GPU enable).
- Added `--gpu` flag to `blender/build_building.py` (OPTIX→CUDA→HIP→METAL fallback, refresh_devices, GPU devices on). Default remains CPU for GLB export runs.

## Stage 2 — Building
- Base script: `blender/build_building.py` (brightlife_render.py absent; no /assets/source drawings — existing 16×11 m, 6×3.2 m scripted dims retained, not invented for a real project).
- Added: glass balustrade panels on all balconies; ground-floor shopfront (full-height glazing, aluminium mullions/head/sill, recessed glass door, BRIGHTLIFE sign text); rooftop terrace railings (front + sides above parapet). Existing: window frames/mullions/transoms, sill ledges + lintels, entrance canopy + glazed doors, sun fins.
- Collections: objects classified into STRUCTURE / GLAZING / MEP / SITE (by material/object prefix/top-parent) at build end; parenting unchanged.
- Materials: CC0 photographic PBR already in use (PolyHaven). ambientCG API probed once — response had no usable asset id in this environment; kept PolyHaven CC0 maps (same license class), logged in ASSETS.md.
- `python -m py_compile blender/build_building.py` OK.

## Stage 3 — Chennai environment
- HDRI: Poly Haven CC0 `kloppenheim_06_puresky` (2k .hdr, 4,434,394 bytes) → `assets/hdri/kloppenheim_06_puresky.hdr`; wired via `--hdri` (TexEnvironment replaces Nishita sky in world; sun kept as matched directional).
- Trees/cars: NO CC0 tree/car/people models sourced → omitted from this run's stills via `--omit-trees-cars` (script-authored placeholder trees/cars excluded). Logged in ASSETS.md. Street context retained (road/kerb/footpath/compound/gate/parking/streetlights/neighbours).
- PARTIAL: environment is stills-only in this run; web GLB unchanged.
