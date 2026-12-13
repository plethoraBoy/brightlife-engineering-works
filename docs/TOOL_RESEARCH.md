# Tool and resource research (master directive §3–4)

Evaluated 2026-12-13 against this repository (Next.js 16.5, three 0.187,
R3F 9.8, Blender 4.5/5.1/5.3, Sculta 0.4.6, RTX 3070 Ti). Principle: adopt only
what measurably improves quality/performance; never combine competing
renderers; never copy another site's design.

## 3D engines

| Resource | Capability | Decision | Rationale |
| --- | --- | --- | --- |
| Three.js + R3F (existing) | PBR, GLTF/Draco/KTX2, post-processing, instancing | **Adopted (primary)** | Already integrated (`HomeScene`, `BuildingScene`), adaptive tiers measured. |
| Babylon.js | Full engine, PBR, inspector | Rejected | Second renderer would duplicate the working R3F stack for no measured gain. |
| PlayCanvas | Cloud editor + engine | Rejected | Editor-centric workflow conflicts with our scripted Blender/Sculta pipeline. |
| Needle Engine | three.js → USD/WebXR export | Deferred | Useful only for AR/USD delivery; no current requirement. |
| Polygon.js | Node-based WebGL authoring | Rejected | Overlaps Blender Geometry Nodes/Sculta; another authoring paradigm to maintain. |
| A-Frame | WebXR primitives on three.js | Rejected | VR-first; our audience is desktop/mobile web. |
| model-viewer (`<model-viewer>`) | Lightweight GLB viewer/carbon UI | Rejected | Would fork the hero interaction (scroll story, tiers, overlays) already built in R3F. |

## Galleries / UI references (inspiration only, nothing copied)

- awwwards.com/websites/3d and mesh3d.gallery: cinematic hero, scroll-driven
  camera, restrained motion — already reflected in `HomeExperience` scroll
  story and editorial layout. No assets or layouts copied.
- threeui.com: component patterns (floating controls, technical panels,
  floor/system selectors) informed the existing hero rail/dock/readout and
  the new installed-equipment inspector. No code copied.

## Blender ecosystem

### EL4CTEO/blender-skills (MIT, Blender 5.2/5.3, 32 skills, 45 headless tools)
Relevant specialists: hard-surface modeling, retopology/UV, PBR materials,
texture baking, geometry nodes, asset QA, export pipelines, lighting/lookdev,
rendering. **Evaluated; install deferred.** Its workflows map closely onto
`blender/scripts/` (validate/import/materials/UV/bake/render/export) which are
already implemented and verified headlessly. Installing via
`npx @el4cteo/blender-skills --agent opencode --project .` would duplicate
our eight project `SKILL-*.md` files. Borrowed ideas adopted: `--require-pass`
style checks (mirrored by our validators' exit codes) and `BLENDER_EXE`
explicit-binary resolution (mirrored by `BRIGHTLIFE_BLENDER` in `config.py`).

### Sculpt Mode evaluation
Sculpting (Draw/Clay/Crease/Smooth/Inflate/Grab/Snake Hook, Dyntopo, Voxel
Remesh, Multiresolution) is a manual, GUI-driven workflow for organic forms.
Our organic elements are tree canopies (displaced spheres + alpha leaf cards,
scripted in `build_building.py`) — deterministic and reproducible headlessly,
which manual sculpting is not. **Decision: not used for engineering geometry**
(correct per directive: sculpting must not substitute for accurate modeling);
canopy displacement already provides the organic read at hero distance.

### Geometry Nodes evaluation
GN could generate railings, cable trays, repetitive equipment. Our builder
already generates these deterministically with scripted modifiers
(bevel/subdivision/displacement) and joins per floor/material. Rewriting the
proven builder in GN risks breaking the web-relied floor hierarchy.
**Evaluated; deferred** — revisit only for new repetitive systems (e.g. tray
runs) where a node graph is demonstrably simpler than Python loops.

### Hard-surface modeling (adopted practice)
Boolean/bevel/weighted-normal/non-destructive stacks are used in
`build_building.py` (applied before export) and Sculta components use
bevel + manifold booleans with strict validation. Matches the
blender-skills hard-surface guidance without installing it.

## CAD / parametric engineering

### earthtojake/text-to-cad (MIT; build123d + OpenCASCADE → STEP/STL/3MF/GLB)
Real CAD kernels, manufacturing/stress checks, engineering drawings.
**Evaluated; deferred.** Sculta already provides millimetre-parametric,
watertight engineering components (42 definitions) with strict validation,
and Blender covers assembly. build123d/OCP would add a large native wheel
for precision we do not currently need (illustrative, manufacturer-neutral
models). Revisit if a future component needs true STEP-grade fillets,
sheet-metal flat patterns, or FEA. Licensing is compatible (MIT) either way.

### Sculta (GPL-3.0-or-later) — adopted geometry engine
Used via `npx sculta-3d` (0.4.6) for component generation only; the executable
is not redistributed inside the website bundle (assets are GLB outputs).
Legal review flagged in `assets/ASSETS.md` before any proprietary redistribution
of the tool itself.

### wheresryan22/anatomy (MIT; isometric SVG/WebGL explanatory figures)
Beautiful technical-illustration skill; output is stylized SVG figures, not
photoreal 3D. **Evaluated; deferred.** It would introduce a second visual
language alongside the photoreal 3D hero. Our static WebGL-fallback SVG
elevation already covers the no-WebGL case. Could be revisited for /services
diagrams if the design direction changes.

## Quality/tooling adopted in this repo

- glTF Transform 4.5.1 (pinned, via npx): optimize (Draco/KTX2, hierarchy-
  preserving flags), tangents, official Khronos validation in CI.
- KTX-Software (`toktx`, `ktx`): KTX2 encode/extract/check.
- Playwright 1.66.0 + axe-core 4.14: repeatable web QA incl. accessibility.
- GitHub Actions `quality.yml`: lint/build, Playwright QA, GLB validation.
- Lighthouse is run ad hoc locally (scores in `docs/PERFORMANCE.md`) and as a
  CI job (`.github/workflows/quality.yml`, lenient floors: a11y/seo/BP high,
  performance ≥40 under lab throttling).
- Bundle analysis: `@next/bundle-analyzer` wired env-gated in
  `next.config.ts`; verified with `ANALYZE=true npm run build -- --webpack`
  (reports in `.next/analyze/`). The default Turbopack build ignores the
  webpack analyzer plugin, so the flag is required.
- Not adopted: Sentry (needs account/DSN — external limitation) and r3f-perf
  (frame-time probe in `BuildingScene` → `document.body.dataset` already
  provides the diagnostics).
