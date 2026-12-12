# Skill: Photorealistic Materials and Lighting — Brightlife Engineering Works

Purpose: Define the PBR material library and lighting rig so all 3D assets
(read in Blender and Three.js) share a coherent, premium architectural look.

## PBR material library (`blender/scripts/material_library.py`)

~60 materials keyed by name, each with base color, roughness, metallic, IOR,
transmission, alpha. Organized by discipline:

- Electrical: distribution board, switchgear, MCB, junction box, cable tray,
  conduit, mounting bracket (greys, galvanised steel, copper busbar).
- Security: camera shells (matte grey), lenses (black glass), LEDs (emissive),
  brackets (galvanised).
- Network: rack frames (dark metal), ports (brushed metal), link LEDs (emissive green).
- Fire: red cases, glass (manual call point), sprinkler metal (copper/brass).
- Automation: controller grey, touch plates, sensor lenses, LEDs.
- MEP: duct/pipe (galvanised steel), valves (brass), pump (motor grey).
- Building shared: glass, plaster, concrete, asphalt, metal, rubber.

## Lighting presets (`blender/scripts/lighting.py`)

- DAY: sun 2.7 (warm white), fill 0.55 (cool), rim 0.35 — crisp architectural daylight.
- EVENING: sun 0.8 (golden), fill 0.22, rim 0.9 — warm, low-angle evening.
- Three.js mirror (`src/three/HomeScene.tsx`): directional + hemisphere +
  point lights, exposure 1.14 day / 1.0 evening.

## Environment

- HDRI: `assets/hdri/kloppenheim_06_puresky.hdr` (CC0, Poly Haven) — PMREM env
  in Three.js, Blender world environment node for Cycles.
- Background: HDRI equirectangular as scene background (soft sky, not flat cream).

## Validation

- Every material in library has roughness/metallic within [0,1].
- Glass: transmission>0, IOR 1.52, roughness <0.1.
- Emissive LEDs: flagged as emissive, strength 2.0-3.0.
- Renders inspected for blown highlights / crushed shadows; denoise on.

## Never do

- Do not claim photorealism; this is real-time PBR visualization.
- Do not use web images as building renders (CC0 photographic textures only).
- Do not make everything excessively dirty/grungy; premium clean architectural.
