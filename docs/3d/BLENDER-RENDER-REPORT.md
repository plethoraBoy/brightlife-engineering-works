# Blender / Cycles Render Report

Date: 2026-03-12
Blender: 5.3.0 (build 2026-11-10)
GPU: NVIDIA GeForce RTX 3070 Ti, 8192 MiB VRAM, driver 621.47
Render device: **OPTIX** (verified GPU; CUDA device also enumerated)

## Production source

- Original preserved: `blender/source.blend` (untouched)
- Production scene: `blender/production/source.blend` → `blender/production/source-v2.blend`
  (created by `blender/scripts/relink_textures.py` after relinking all 13 external textures)
- Scene contents: 3,977 objects (3,957 meshes), 796,132 triangles, 43 materials,
  20 images, collections: Balconies, Collection, Glazing, MEP, Site, Structure, Trees.

## Render configuration

Script: `blender/scripts/render_reference.py`

| Setting | Value |
|---|---|
| Engine | Cycles (path tracing) |
| Device | GPU — OPTIX |
| Samples | 96 (adaptive sampling, threshold 0.02) |
| Denoiser | OpenImageDenoise |
| Bounces | total 8; diffuse 3; glossy 4; transmission 6; transparent 8 |
| Caustics | reflective/refractive off |
| Resolution | 1920 × 1080 |
| Color management | AgX, Medium High Contrast |
| World | Poly Haven Kloppenheim 06 Pure Sky HDRI (CC0) |
| Lighting | Project day preset (sun + fill + rim); evening preset for the dusk shot |
| Cameras | `HeroCamera` + per-system cameras from `blender/scripts/camera.py` |

Render presets are parameterised in the script (`--samples`, `--res-x`, `--res-y`,
`--shots`, `--smoke`), so development previews, material inspection and final
architectural renders share one verified workflow.

## Actual render outputs (`renders/blender-pass/`)

| Shot | File | Render time |
|---|---|---|
| Exterior hero | `hero.png` | 15.4 s |
| Aerial / environment overview | `aerial.png` | 15.5 s |
| Facade material close-up | `material-facade.png` | 19.9 s |
| Electrical inspection | `system-electrical.png` | 16.6 s |
| Security inspection | `system-security.png` | 16.6 s |
| Network inspection | `system-network.png` | 16.2 s |
| Fire inspection | `system-fire.png` | 17.0 s |
| Automation inspection | `system-automation.png` | 17.8 s |
| MEP inspection | `system-mep.png` | 16.6 s |
| Evening exterior | `hero-evening.png` | 13.7 s |

Manifest with machine-readable evidence: `renders/blender-pass/render-manifest.json`.
Render logs: `renders/blender-pass-render.log`, `renders/blender-pass-render2.log`.

## Inspection and corrections performed

1. **First pass:** all 10 shots rendered on OptiX. Inspection found:
   - `system-electrical.png` was blocked by tree canopy geometry.
   - `hero-evening.png` was indistinguishable from daylight (HDRI dominated).
2. **Corrections applied** in `render_reference.py`:
   - Vegetation hidden for system inspection shots (restored afterwards).
   - Evening preset now dims the HDRI (strength 0.32, warm tint) and raises
     exposure so the warm low-angle lighting reads.
3. **Second pass:** the six system shots and the evening shot were re-rendered
   and re-inspected. Tree blockage resolved; the evening shot now reads as dusk
   with long soft shadows and warm facade light.

## Honest limitations

- System inspection cameras are positioned inside service zones; exterior walls
  still hide most equipment. These stills document the architecture at the
  service locations, not an x-ray of every installation. The interactive web
  viewer (system isolation / x-ray / exploded modes) is the intended way to see
  components.
- Vegetation is script-generated and remains stylised up close.
- Only 1k diffuse/roughness texture maps are available for the relinked materials.
- Render times are for this scene on this GPU; they are measured, not estimated.
