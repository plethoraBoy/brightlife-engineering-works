# Performance Report

Date: 2026-03-12

## Environment

| Item | Value |
|---|---|
| GPU present | NVIDIA GeForce RTX 3070 Ti, 8192 MiB, driver 621.47 |
| Blender | 5.3.0, Cycles, OptiX GPU (verified) |
| Browser QA | Headless Chromium (Playwright 1.66) |
| WebGL renderer in headless | ANGLE Vulkan SwiftShader (software) |
| Probe script | `scripts/perf-probe.mjs` |

## Real GPU work (Blender Cycles) — measured

10 path-traced stills at 1920×1080 / 96 samples with OIDN denoising on the
RTX 3070 Ti via OptiX completed in ~4.5 minutes total. Per-shot times
(13.7–46.1 s) are recorded in `renders/blender-pass/render-manifest.json` and
`docs/3d/BLENDER-RENDER-REPORT.md`. This is genuine measured GPU rendering.

## Browser measurements (software rendering only)

Measured with a 5-second rAF frame counter (headless Chromium, SwiftShader):

| Viewport | rAF frames | Seconds | Measured FPS |
|---|---:|---:|---:|
| 1440×900 | 3 | 7.4 | 0.4 |
| 390×844 | 9 | 5.1 | 1.7 |

`document.body.dataset.frameMs` / `tier` / `firstFrameMs` were not populated
within the probe window under software rendering, so no derived FPS is claimed
from them.

**These numbers are NOT RTX 3070 Ti performance.** They measure a software
rasterizer in a headless browser and are reported only as an honest floor and
to document that real GPU browser FPS remains unverified in this environment.

## Asset weight (from GLB validation)

- 50 GLBs validated, total 19,858,588 bytes (~19 MB).
- Building LOD0 Draco+KTX2 and a WebP fallback are present; mobile tiers select LOD1/LOD2.
- HDRI 1k is ~1.1 MB.

## Optimizations in place (code-verified)

- Adaptive quality tiers (DPR, shadows, postprocessing, LOD) preserved.
- Postprocessing reduced (N8AO intensity 0.55→0.38, Bloom 0.14→0.08) which also lowers per-frame cost.
- Fog pushed back and HDRI background de-blurred (visual, not cost).
- Instanced tree LODs, frustum culling and disposal are existing architecture.

## Limitations / next steps

- To measure real GPU browser FPS: run headed Chromium on the RTX 3070 Ti machine and re-run `node scripts/perf-probe.mjs` (or Lighthouse). This was not possible in the headless CLI environment used here.
- No Lighthouse run (requires a GPU-capable headed browser session for meaningful 3D numbers).
- Physical mobile devices were not available; mobile results are emulation only.
