# Skill Execution Matrix

Updated: 2026-03-12 (after Blender + browser QA execution)

This is an evidence-based matrix. It does not claim that all ~540 installed skills were used.

## Discovery sources
- Repo root project skills: 8 `SKILL-*.md` files (all read in full).
- Runtime available skills catalog (system skills); relevant ones selected and applied.
- No skills inventory file was present in the workspace, so no fabricated inventory was added.

## Project-specific skills

| Skill | Source | Read fully | Applicable | Implementation stage | Evidence |
|---|---|---:|---:|---|---|
| SKILL-3D-ART-DIRECTION.md | repo root | Yes | Yes | Art direction, 3D tuning | `docs/redesign/ART-DIRECTION.md`; hero overlay/blur reduction (`home.css`, `BuildingScene.tsx`, `HomeScene.tsx`) |
| SKILL-BLENDER-SCENE-ENGINEERING.md | repo root | Yes | Yes | Blender production | `blender/scripts/inspect_scene.py`, `relink_textures.py`, `render_reference.py`; `blender/production/source-v2.blend`; `docs/3d/BLENDER-RENDER-REPORT.md` |
| SKILL-GLB-ASSET-OPTIMISATION.md | repo root | Yes | Yes | Asset validation | `npm run validate:glb` → 50 GLBs validated, passed |
| SKILL-MATERIALS-LIGHTING.md | repo root | Yes | Yes | Materials + lighting | 13 Poly Haven CC0 textures relinked; Cycles day/evening presets; `docs/3d/MATERIAL-PROVENANCE.md` |
| SKILL-R3F-ENGINEERING.md | repo root | Yes | Yes | 3D integration | `src/three/HomeScene.tsx`, `src/three/BuildingScene.tsx` tuned (HDRI background, fog, post) |
| SKILL-SCULTA-PROCEDURAL-GEOMETRY.md | repo root | Yes | Partial | Audit | Sculta sources/GLBs verified present and validated; no new Sculta geometry authored this pass |
| SKILL-VISUAL-REGRESSION-QA.md | repo root | Yes | Yes | QA | `npm run qa:web` full suite: 66 screenshots, axe, interactions, contact form; `docs/qa/` |
| SKILL-WEBSITE-PERFORMANCE.md | repo root | Yes | Partial | Performance safeguards | Adaptive tiers preserved; frame probe pending final measurement; no physical-device claims |

## Key system skills applied

| Skill | Read/used | Stage | Evidence |
|---|---:|---|---|
| frontend-design / frontend-ui-engineering | Yes | UI redesign | New palette, nav, routes, shared discipline template |
| accessibility / accessibility-engineering | Yes | QA | axe-core clean across 11 routes (final run); contrast fixes in `page.css`, `lab.css` |
| seo | Yes | Metadata | `sitemap.ts` expanded; per-route metadata/titles verified in QA |
| nextjs-app-router-patterns | Yes | Routing | App Router pages added; production build verified |
| playwright-best-practices / e2e-testing-patterns | Yes | Browser QA | `scripts/qa-web.mjs` rewritten (per-viewport browsers, retries, axe, interactions) |
| debugging-and-error-recovery / debugging-strategies | Yes | QA fixes | Diagnosed screenshot pipeline degradation, Lenis/click starvation, contrast-on-light-band bug |
| performance-optimization | Yes | 3D tuning | Reduced postprocessing cost; adaptive tier system preserved |
| typescript-advanced-types / modern-javascript-patterns | Used | Code | `npx tsc --noEmit` clean |
| git-workflow-and-versioning | Used | Delivery | Feature branch + staged commits |

## Executed vs not executed
- **Executed with evidence:** Blender 5.3 Cycles path tracing on RTX 3070 Ti (OptiX), 10 renders at 1920×1080; Playwright browser QA; axe accessibility scan; lint; TypeScript; production build; GLB validation.
- **Not executed / partial:** physical mobile-device testing (emulated viewports only); real GPU browser FPS measurement (headless Chromium uses software WebGL in this environment); new Sculta geometry; GitHub push (depends on credentials/permissions).
- **Not applicable:** unrelated domain skills (finance, blockchain, ML training, Kubernetes, etc.).
