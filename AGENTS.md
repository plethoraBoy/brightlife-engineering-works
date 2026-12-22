<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Brightlife Engineering Works — Permanent Agent Rules

These rules apply to every agent working in this repository.

## 1. Skills-first execution
- Read all relevant available skills before implementation. Project-specific skills live at repo root: `SKILL-3D-ART-DIRECTION.md`, `SKILL-BLENDER-SCENE-ENGINEERING.md`, `SKILL-GLB-ASSET-OPTIMISATION.md`, `SKILL-MATERIALS-LIGHTING.md`, `SKILL-R3F-ENGINEERING.md`, `SKILL-SCULTA-PROCEDURAL-GEOMETRY.md`, `SKILL-VISUAL-REGRESSION-QA.md`, `SKILL-WEBSITE-PERFORMANCE.md`.
- Use applicable installed system skills (frontend, accessibility, SEO, performance, testing, 3D, animation, content) and record evidence in `docs/skills/SKILL-EXECUTION-MATRIX.md`.
- Do not claim a skill was applied if it was not read/used. Mark non-applicable skills with a reason.

## 2. Blender / 3D production
- Blender is the primary source for architecture, materials, lighting, and reference rendering. Preserve source `.blend` files; never overwrite source assets with incomplete exports.
- Use Cycles path-traced reference renders for material/lighting/architecture approval when Blender + GPU are available. If GPU/Cycles cannot run in the current environment, record the exact blocker and do not claim renders were produced.
- Preserve floor-group hierarchy (`floor_0..floor_5`, `roof`, `basement`, `site`) in GLB exports. Validate GLBs with `npm run validate:glb`.
- Use real, licensed PBR material sources. Keep provenance in `docs/3d/MATERIAL-PROVENANCE.md`. Never label procedural/AI textures as photogrammetry scans.

## 3. Visual quality bar
- Premium architectural/engineering CGI direction: honest realism, restrained materials, natural lighting, no cartoon/toy/low-poly look.
- Do not hide geometry or material defects with blur, bloom, overlays, or fake postprocessing.
- Do not claim photorealism; use "real-time PBR visualization" / "illustrative architectural model" where appropriate.
- No fake company information (clients, awards, testimonials, project locations, certifications, ratings, performance claims).

## 4. Implementation & verification
- Inspect actual browser screenshots before claiming visual completion. Test responsive breakpoints (desktop/mobile/tablet).
- Run relevant checks: `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run validate:glb`, `npm run qa:web` (or actual equivalent). Record real results.
- Do not weaken tests to get green. Fix root causes.
- Preserve accessibility (keyboard, focus, semantics, contrast, reduced motion, WebGL fallback) and SEO/business accuracy.
- Keep secrets out of frontend code.

## 5. Git / delivery discipline
- Work on a dedicated feature branch for major redesign work. Inspect `git status` before edits; preserve unrelated changes.
- Commit verified logical stages with clear messages. Do not deploy without explicit authorization.
- Final reports must only include work actually performed, with evidence (files, commands, screenshots, measurements).
