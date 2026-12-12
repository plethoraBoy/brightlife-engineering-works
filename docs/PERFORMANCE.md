# Performance (measured)

All numbers below were measured on this machine with Playwright driving the
running site (`npm run dev`, http://localhost:5173) at the viewports listed.
Nothing here is estimated.

## Machine

| Component | Value |
| --- | --- |
| GPU | NVIDIA RTX 3070 Ti (8 GB) |
| OS | Windows |
| Browser | Chromium (headless) via Playwright |

## Hero results

| Viewport | Tier held | Avg frame time | Avg FPS | First 3D frame |
| --- | --- | --- | --- | --- |
| 1440 x 900 | 0 (LOD0, full post) | 14.0 ms | ~71 fps | ~4.0 s |
| 390 x 844 | 4 (LOD1) | 9.7 ms | ~103 fps | ~3.0 s |

Phone numbers are a desktop GPU at a phone viewport, not real phone
hardware. Treat them as a layout and budget check, not a device guarantee.

Frame time is the 120-frame average reported by the probe in
`BuildingScene`. FPS is derived from it (1000 / ms); the headless browser is
not v-synced, so FPS can read above 60.

## What tier 0 renders

- LOD0 GLB (601,534 tris), all overlays, instanced trees LOD0.
- Device pixel ratio up to 2, shadow map 4096 (2048 at tier 1), PCF soft shadows.
- SSAO (16 samples) + SMAA + Bloom + Vignette via EffectComposer.
- HDRI environment (PMREM), clearcoat glass, anisotropic textures, tree sway.

At 1440 x 900 this held 14.0 ms average, inside a 16.7 ms
60 fps budget. The adaptive manager still steps down automatically
(pixel ratio, then shadows, then post, then LOD) on slower GPUs.

## Download (1440 x 900, dev server, compressed transfer)

| Asset | Size |
| --- | --- |
| building_lod0.glb | 4,465 KB |
| building_lod1.glb | ~2,678 KB |
| building_lod2.glb | ~1,560 KB |
| tree_lod0/1/2.glb | 259 / 173 / 136 KB |
| Sculta components (42 GLBs on disk) | 414 KiB total |
| HDRI (1k) | 1,146 KB |
| JS + CSS (dev build) | ~2,041 KB |
| Draco/Basis wasm | ~330 KB |
| Fonts + poster | ~157 KB |
| **Total** | **~8.7 MB** |

Production JS is smaller than the dev build; GLB and HDRI sizes are the same.

WebP fallback GLB (`building_lod0_webp.glb`, 4.27 MB) loads only when KTX2
or Draco decoding fails.

## Honest limits

- A browser cannot match offline CGI (path-traced stills). This is a
  high-quality real-time visualization, not photorealism.
- Bloom and SSAO soften detail; the tier system trades them away first.
- Real phone measurement (Safari/Chrome on hardware) was not possible in
  this environment and remains unverified.
