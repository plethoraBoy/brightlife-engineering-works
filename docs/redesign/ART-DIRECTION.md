# Art Direction (Phase 3)

## Concept
**Architectural Ledger** — a premium, editorial engineering identity for Brightlife Engineering Works.
The website presents Brightlife as a disciplined building-systems engineering partner: calm, precise, real-world, and technically credible.

## Visual principles
- Architecture first: the 3D building is the hero, not hidden behind overlays.
- Editorial clarity: strong serif headlines, clean sans body, mono labels for technical metadata.
- Material honesty: stone/paper surfaces, deep ink text, oxidized-accent (copper/rust) highlights, no neon/futuristic UI.
- Restrained motion: reveal + camera/section transitions only where they support understanding.
- Evidence over claims: illustrative 3D labeled as conceptual; no fake projects/stats/testimonials.

## Color system (implemented)
- Paper / stone: `#F4F1EB` (base), `#FAF8F4` (raised), `#ECE8DF` (deep)
- Ink: `#171816` (primary), `#52544D` (secondary)
- Line: `rgba(23,24,22,0.14)`
- Accent (oxide/copper): `#9A4A2D`, deep `#743821`
- Dark section: `#1F2A26` with light stone text

## Typography (implemented)
- Display/serif: Instrument Serif (editorial, architectural headlines)
- Sans: Instrument Sans (UI/body)
- Mono: IBM Plex Mono (labels, metadata, technical cues)

## Layout rules
- Wide editorial grid with generous whitespace and clear section labels.
- No repetitive SaaS feature-card grid as the primary pattern; use disciplined lists, splits, and specimen/catalogue rows.
- Hero text occupies a limited left column; 3D model remains visible on the right/center.
- Mobile: single-column, controls remain usable, 3D does not obscure content.

## 3D / imagery direction
- Real-time PBR visualization calibrated toward Cycles reference intent: crisp HDRI background (low blur), natural exposure, restrained fog/bloom.
- Concrete/plaster/metal/glass materials read physically plausible; no plastic toy look.
- Environment context (ground, road, trees, neighboring context) retained; architecture remains dominant.

## Motion direction
- GSAP/scroll reveals used sparingly for section entrance and narrative flow.
- No constant decorative animation; respect `prefers-reduced-motion`.
- Camera moves are slow and purposeful.

## Page-by-page strategy
- **Home**: immersive building arrival + company value + disciplines + process + coverage + contact.
- **About**: verified company story, principles, process, coverage.
- **Services**: discipline overview/laboratory with links/anchors to system details.
- **Electrical/Security/Network/Fire/Automation/MEP**: discipline-specific scope, deliverables, components, CTA.
- **Projects/Capabilities**: honest capability catalogue; illustrative 3D clearly labeled; no fake case studies.
- **Contact**: direct enquiry, validated form, verified contact details.

## Implemented in this pass
- Palette refined to stone/ink/oxide.
- Hero cream overlays reduced so the building is visible.
- 3D background blur/haze reduced; exposure/postprocessing tuned for clarity.
- Navigation/sitemap expanded for core site structure.
- New About/Projects/discipline routes added with consistent design system.
