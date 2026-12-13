# Performance (measured)

All numbers below were measured on this machine with Playwright driving the
running production site (`npm run start`, http://localhost:5173) at the
viewports listed via `npm run qa:web`. Nothing here is estimated.

## Machine

| Component | Value |
| --- | --- |
| GPU | NVIDIA RTX 3070 Ti (8 GB) |
| OS | Windows |
| Browser | Chromium (headless) via Playwright |

## Hero results

| Viewport | Tier held | Avg frame time | Avg FPS | First 3D frame |
| --- | --- | --- | --- | --- |
| 1440 x 900 | 0 (LOD0, full post) | 16.7 ms (vsync cap) | ~60 fps | ~5.2 s |
| 390 x 844 | 5 (LOD2) | 16.7 ms (vsync cap) | ~60 fps | ~4.3 s |

Phone numbers are a desktop GPU at a phone viewport, not real phone
hardware. Treat them as a layout and budget check, not a device guarantee.

Frame time is the 120-frame average reported by the probe in
`BuildingScene`. In this production QA run the headless browser reports at
the 60 Hz vsync cap (16.7 ms), so FPS reads ~60; earlier uncapped dev
measurements on the previous 601k-tri LOD0 read 14.0 ms (~71 fps).

## What tier 0 renders

- LOD0 GLB (748,912 tris, photographic diffuse/normal/roughness KTX2), all overlays, instanced trees LOD0.
- Device pixel ratio up to 2, shadow map 4096 (2048 at tier 1), PCF shadows.
- N8AO + SMAA + Bloom via EffectComposer.
- HDRI environment + photographic sky background (PMREM), clearcoat glass, anisotropic textures, tree sway, far ground disc.

At 1440 x 900 this held the 60 fps vsync cap in production QA. The adaptive
manager still steps down automatically (pixel ratio, then shadows, then
post, then LOD) on slower GPUs.

## Download (file sizes on disk; only one building LOD loads per tier)

| Asset | Size |
| --- | --- |
| building_lod0.glb (748,912 tris) | 8,611,372 B |
| building_lod1.glb (149,729 tris, 512px textures) | 3,593,788 B |
| building_lod2.glb (50,824 tris, 256px textures) | 1,346,224 B |
| tree_lod0/1/2.glb | 269,984 / 181,476 / 143,852 B |
| Sculta components (42 GLBs on disk) | 424,108 B total |
| HDRI (1k) | 1,173,154 B |
| Draco/Basis wasm (public decoders) | self-hosted under `public/draco`, `public/ktx2` |

Desktop tier 0 initially downloads LOD0 + trees + HDRI (~10.2 MB before
JS/CSS/gzip). Production JS is smaller than the old dev-build figure.

The legacy WebP GLB on disk still contains the flawed baked atlases and is
not wired into the loader; the poster image is the current visual fallback
while/if the GLB fails.

## Lighthouse (home, production, local Chrome, 2026-12-13)

| Category | Score |
| --- | --- |
| Performance | 69 |
| Accessibility | 100 |
| Best practices | 100 |
| SEO | 100 |

LCP 0.9 s, CLS 0, Speed Index ~3.3 s. Performance is dragged by Total
Blocking Time (~7.0 s) / Interactive (~14.4 s) under Lighthouse CPU
throttling: the page eagerly initialises the Three.js scene, GLB decode
and post-processing. This is a lab-throttled figure on this machine, not a
field measurement. Axe-core in `npm run qa:web` reports zero violations
(all routes) at desktop viewport.

## Honest limits

- A browser cannot match offline CGI (path-traced stills). This is a
  high-quality real-time visualization, not photorealism.
- Bloom and N8AO soften detail; the tier system trades them away first.
- Regenerated LOD0 has no generated tangents (Three.js derives them); explicit tangents validated but grew the file to 10.3 MB, so they were not adopted.
- Real phone measurement (Safari/Chrome on hardware) was not possible in
  this environment and remains unverified.
