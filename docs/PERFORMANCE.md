# Performance notes (hotel hero)

Branch `hotel-hero` (from `render-3d-web`). Measured 2026-12-06 on the dev machine.

## Environment
| Item | Value |
|---|---|
| GPU | NVIDIA GeForce RTX 3070 Ti, 8192 MiB |
| Viewport | 1440×900 desktop, 390×844 phone |
| Browser | Playwright Chromium, deviceScaleFactor 1 |
| Server | Next.js 16.5 dev server (Turbopack), first load after compile |
| Probe | 120-frame average frame time exposed as `document.body.dataset.frameMs` |

## Measured
| Viewport | Avg frame time | Effective FPS | Quality tier | Notes |
|---|---|---|---|---|
| 1440×900 | 6.9 ms | ~145 (vsync-capped) | 0 | LOD0, shadows + SSAO on |
| 390×844 | 6.9 ms | ~145 (vsync-capped) | 4 | LOD1, shadows + SSAO off |

- Time to first 3D frame: ~3.0 s desktop, ~3.1 s phone (cold dev server).
- No console errors on either viewport.
- The adaptive tier stayed at its initial value in both runs; the probe reports the
  values above on `document.body`.

## Download (desktop, first load)
| Asset | Size |
|---|---|
| Site GLB (`building_lod0.glb`, old building hidden at runtime) | 5.01 MB |
| Hotel GLB (`hotel.glb`, user-supplied model) | 1.14 MB |
| Tree LOD0 | 0.27 MB |
| HDRI (1k Poly Haven CC0) | 1.17 MB |
| **Total (approx.)** | **~7.6 MB** |

Phone starts at tier 4/5 and uses `tree_lod1/2` and `building_lod1/2`, which are
smaller; the hotel GLB is the same file at every tier.

## Caveats
- deviceScaleFactor 1; a real HiDPI display renders more pixels (the adaptive tier
  steps the pixel ratio down when frame time rises above 20 ms).
- Dev server, no CPU throttling, warm GPU.
- The site GLB still contains the old engineering building geometry (hidden at
  runtime). A site-only re-export would cut several MB; not done here because it
  would require re-authoring the baked site lighting.
