# Skill: Visual Regression and Browser QA — Brightlife Engineering Works

Purpose: Catch visible design defects and browser issues before release;
inspect actual screenshots rather than merely reporting.

## Screenshot checkpoints (`docs/screenshots/`)

- `hero-1440.png` / `hero-390.png` — full hero at both viewports.
- `stage-1440.png` — 3D canvas close-up for geometry/material inspection.

## What to inspect per render

| Defect | Action |
| --- | --- |
| Geometry defects (holes, bad bevels) | Fix in Blender source, re-export |
| Bad material response (wrong roughness/metallic) | Fix material_library.py |
| Lighting issues (blown highlights, crushed shadows) | Fix lighting.py presets |
| Texture stretching | Fix UV mapping (uv_mapping.py) |
| Incorrect scale | Verify against 16m x 11m grid |
| Overexposed highlights | Adjust HDRI strength / sun energy |
| Unrealistic reflections | Check envMapIntensity per material |
| Floating objects | Fix placement coordinates |
| Intersection errors | Adjust component positions |
| Poor camera composition | Adjust CAMERA_STORY / DEFAULT_VIEW |

## Browser QA (Playwright)

- Goto `http://localhost:5173/`, wait for networkidle + 10s settle.
- Capture `document.body.dataset.frameMs`, `dataset.tier`, `dataset.firstFrameMs`.
- Console errors must be zero — any error blocks release.
- Check all routes: /, /contact, /electrical, /services, /robots.txt, /sitemap.xml.
- Check desktop (1440x900), tablet, mobile (390x844) layouts.
- Check WebGL failure handling (static SVG elevation).
- Check 3D loading + interaction (poster shows until first LOD).
- Check reduced motion (scroll camera frozen, tree sway off).

## Commands

```
npm run lint
npm run build
# then screenshot via Playwright, inspect docs/screenshots/
```

## Never report

- Do not report simulated mobile viewport as real device measurement.
- Do not report estimated performance — measure with Playwright probe.
- Do not ship with console errors.
