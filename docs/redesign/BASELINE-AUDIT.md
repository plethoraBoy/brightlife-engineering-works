# Baseline Audit (Phase 2)

Date: 2026-03-12
Branch: `main` (audit performed before redesign edits were committed)

## Sources inspected
- `AGENTS.md` (Next.js auto-rules only; no project quality rules)
- Project skills: all 8 `SKILL-*.md` files at repo root (read fully)
- App/routes: `src/app/*` (home, services, electrical, contact, robots, sitemap)
- Core UI: `src/components/home/*`, `src/components/SiteNav.tsx`, `src/components/SiteFooter.tsx`, `src/app/globals.css`
- 3D: `src/three/HomeScene.tsx`, `src/three/BuildingScene.tsx`, `src/three/BuildingModel.tsx`, `src/three/SiteCars.tsx`, `src/three/sceneState.ts`
- Content/data: `src/lib/content.ts`
- Assets/scripts: `public/3d/*`, `public/hdri/*`, `blender/*`, `sculta/*`, `scripts/qa-web.mjs`, `scripts/validate-glb.mjs`
- Existing docs: `docs/DECISIONS.md`, `docs/FINAL_REPORT.md`, `docs/PERFORMANCE.md`, `docs/TOOL_RESEARCH.md`

## Baseline route map (actual)
- `/` (home, 3D hero + marketing sections)
- `/services` (systems laboratory/catalogue)
- `/electrical` (electrical page)
- `/contact` (contact/enquiry)
- `/robots.txt`, `/sitemap.xml`

## Baseline visual/UX issues (from code + prompt screenshot reference)
1. **Excessive cream overlays** over the 3D hero (`home.css` linear gradients with 0.72–0.97 alpha) obscured the building.
2. **Washed/blurred environment background** in real-time scene (`BuildingScene.tsx` HDRI background blur 0.85, intensity 0.75) reduced architectural clarity.
3. **Postprocessing softness risk**: N8AO + Bloom + SMAA on high tier could soften/flatten detail when combined with fog/overlays.
4. **Fog/haze** (`HomeScene.tsx` fog 220–620) reduced contrast/depth readability.
5. **Navigation/sitemap mismatch with requested redesign scope**: only 4 primary routes; missing About/Projects/discipline pages.
6. **Brand system was generic “paper/cream”** and needed stronger architectural editorial direction and clearer hierarchy.
7. **AGENTS.md lacked permanent project rules** required by master prompt.

## 3D/asset baseline (actual files present)
- GLBs present: `public/3d/building_lod0.glb`, `building_lod1.glb`, `building_lod2.glb`, `building_lod0_webp.glb`, `site_trees_*.glb`, `sculta/cars/street_car.glb`, discipline GLBs under `public/3d/sculta/*`.
- HDRI present: `public/hdri/kloppenheim_06_puresky_1k.hdr`.
- Blender sources/scripts present (`blender/source.blend`, pipeline scripts). Sculta component sources present (`sculta/components/*`).

## Constraints / environment notes
- No attached screenshot file was available in the chat workspace; baseline visual issues were assessed from code and the user-provided issue list.
- Blender/Cycles GPU rendering could not be executed in this CLI turn (no verified Blender GUI/Cycles run performed here). Existing Blender source/renders/scripts were audited.
- Real device performance (physical mobile hardware) not measured in this turn; only code-level performance safeguards reviewed.

## Baseline commands to run after redesign
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run validate:glb`
- `npm run qa:web` (requires Playwright/browser runtime)
