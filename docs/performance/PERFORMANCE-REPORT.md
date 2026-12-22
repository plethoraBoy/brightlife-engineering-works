# Performance Report

Date: 2026-03-12

## Environment

| Item | Value |
|---|---|
| GPU | NVIDIA GeForce RTX 3070 Ti, 8192 MiB, driver 621.47 |
| Blender | 5.3.0, Cycles, OptiX GPU (verified) |
| Browser | Playwright Chromium, **headed** for GPU measurement |
| WebGL renderer (headed) | ANGLE, NVIDIA GeForce RTX 3070 Ti, Direct3D11 |
| WebGL renderer (headless) | ANGLE Vulkan SwiftShader (software) |
| Probe script | `scripts/perf-probe.mjs` (`HEADED=1` for GPU) |

## Real browser GPU measurements (RTX 3070 Ti, headed Chromium)

Evidence: `docs/performance/perf-headed-rtx3070ti.json`

| Viewport | Settled frame time | Settled FPS | Tier | First 3D frame |
|---|---:|---:|---:|---:|
| 1440×900 desktop | **8.5 ms** | **~118 FPS** | 0 (full quality) | ~4.8 s |
| 390×844 mobile emulation | **6.9 ms** | **~145 FPS** | 3 | ~3.1 s |

- The scene's own 120-frame probe settles at 8.5–8.9 ms on desktop, comfortably above the 60 FPS target, at the highest quality tier (LOD0, DPR up to 2, shadows, full post-processing).
- On the mobile viewport the adaptive system starts at tier 5 and **recovers to tier 3** as frame times stay under 12 ms — the upshift logic works as designed.
- Early probe values (29 ms) were warm-up averages during asset loading; the settled series is the number that matters and is what is reported above.
- `measuredRafFps` (109–144 Hz) independently corroborates the settled frame times.

## Blender Cycles GPU timings (measured)

10 path-traced stills at 1920×1080 / 96 samples with OIDN denoising completed in ~4.5 minutes total (13.7–46.1 s per shot) on the RTX 3070 Ti via OptiX. Per-shot data: `renders/blender-pass/render-manifest.json` and `docs/3d/BLENDER-RENDER-REPORT.md`.

## Headless software-rendering floor (for reference only)

Measured with a 5 s rAF counter in headless Chromium (SwiftShader):
0.4 FPS at 1440×900, 1.7 FPS at 390×844. These are software-rasterizer numbers,
not GPU performance, and are superseded by the headed measurements above.

## Asset weight (GLB validation)

- 50 GLBs validated, total 19,858,588 bytes (~19 MB).
- Building LOD0 (Draco + KTX2) plus a WebP fallback; mobile tiers select LOD1/LOD2.
- 1k HDRI (~1.1 MB).

## Optimizations in place (code-verified)

- Adaptive quality tiers (DPR, shadows, postprocessing, LOD) with warm-up guard and hysteresis.
- Postprocessing reduced (N8AO 0.55→0.38, Bloom 0.14→0.08), lowering per-frame cost.
- Instanced tree LODs, frustum culling and GPU resource disposal in the existing architecture.

## Limitations

- The mobile viewport is browser emulation, not a physical phone; tier 3 there reflects a desktop GPU driving a small viewport.
- First 3D frame is ~3–5 s (asset decode); no Lighthouse run was repeated locally after the CI fix, though CI Lighthouse passes.
