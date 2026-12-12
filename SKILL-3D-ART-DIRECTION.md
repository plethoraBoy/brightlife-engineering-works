# Skill: 3D Art Direction — Brightlife Engineering Works

Purpose: Define the visual direction, composition and quality bar for all 3D
renders so every asset reads as premium architectural CGI — never cartoon,
low-poly, toy-like or generic game graphics.

## Visual direction (from the brief)

- Premium architectural-engineering CGI for an engineering consultancy.
- Honest realism: illustrative script-authored models, never claimed
  photorealistic or manufacturer-exact.
- Restrained colours: concrete, plaster, brushed aluminium, glass, industrial
  plastic, rubber, copper, timber, ceramic.
- Strong editorial typography; restrained animation; no unnecessary gradients
  or neon.

## Quality bar (per render)

| Check | Pass condition |
| --- | --- |
| Composition | Building fills ~65-75% of hero at 1440px, clear of headline text |
| Lighting | Sun + fill + rim; no crushed shadows, no blown highlights |
| Materials | PBR, correct roughness/metallic per material library |
| Reflections | HDRI environment visible in glazing and metals |
| Denoising | OpenImageDenoise enabled on all Cycles renders |
| Scale | Objects match SketchUp/web grid (16m x 11m building, 3.2m floors) |

## Awwwards reference

Inspired by the 3D collection: cinematic hero, scroll-driven story,
restrained motion, editorial type. Do not copy — develop an original
Brightlife visual system.

## Do / don't

- DO: bake AO/lighting into diffuse; use HDRI env; denoise; keep units in metres.
- DON'T: claim photorealism; use web images as building renders; invent
  manufacturer-exact models; add gratuitous gradients/neon/cards.

## Validation

- Screenshot every render at 1440x900 and 390x844; inspect for geometry
  defects, texture stretching, floating objects, intersection errors.
- Confirm `docs/PERFORMANCE.md` numbers are measured, not estimated.
