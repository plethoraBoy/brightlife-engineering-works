# Skill: Website Performance — Brightlife Engineering Works

Purpose: Measure, report and hold real performance for the 3D hero across
desktop and mobile viewports. All numbers measured — never estimated.

## Measured results (`docs/PERFORMANCE.md`)

Machine: RTX 3070 Ti 8GB, headless Chromium via Playwright.

| Viewport | Tier | Avg frame | FPS | First 3D frame |
| --- | --- | --- | --- | --- |
| 1440 x 900 | 0 (full) | 14.0 ms | ~71 | ~4.0 s |
| 390 x 844 | 4 (LOD1) | 9.7 ms | ~103 | ~3.0 s |

- Phone figures are desktop GPU at a phone viewport — NOT real device.
- FPS derived from frame-time probe (1000/ms); headless browser not v-synced.
- Total download ~8.7 MB dev (building_lod0 4.5 MB, HDRI 1.1 MB, JS ~2 MB).

## Frame probe

`BuildingScene` reports 120-frame average to `document.body.dataset.frameMs`;
`HomeExperience` steps tier down >20ms (after 6s warm-up), up <12ms for 5s.

## Measurement method (Playwright)

```
# Desktop
viewport 1440x900, sample dataset.frameMs over 5s, report avg + p95.
# Phone viewport
viewport 390x844, same.
```

## Asset budget

- LOD0 GLB 4.5 MB (Draco+KTX2); WebP fallback 4.3 MB.
- HDRI 1.1 MB (1k); tree LODs 0.6 MB total; cars 0.08 MB.
- JS+CSS ~2 MB dev (smaller in production).

## Honest limits

- Browser != offline CGI; real-time PBR, not photorealism.
- Real phone hardware not available — mark unverified, do not fabricate.
- WebGL fallback: static SVG elevation when WebGL unavailable.

## Validation

- `npm run build` passes; `npm run lint` clean.
- Screenshots captured to `docs/screenshots/` for each release.
- Console errors must be zero; any error blocks release.
