# Material & Asset Provenance

Date: 2026-03-12

## Policy
- Use only licensed, verifiable assets for textures/HDRIs/models.
- Never label procedural or AI-generated textures as photogrammetry scans.
- Record source, license, files, and intended use before adding new materials.

## Verified existing assets (this repo)

| Asset | Source (as documented in repo) | License | Files | Intended use | Verification status |
|---|---|---|---|---|---|
| Kloppenheim 06 Pure Sky HDRI | Poly Haven (named in project skills/docs) | CC0 (per project docs) | `public/hdri/kloppenheim_06_puresky_1k.hdr`, `assets/hdri/kloppenheim_06_puresky.hdr` | Environment lighting/reflection/background | Verified file present; license per existing project documentation |
| Building GLB exports | Generated from project Blender/Sculta pipeline | Project-authored | `public/3d/building_lod*.glb` | Real-time building model | Verified files present |
| Sculta component GLBs | Generated from Sculta scripts/components | Project-authored geometry; Sculta tool is GPL-3.0 | `public/3d/sculta/**/*.glb`, `sculta/components/**` | Engineering component visualization | Verified files present |
| Tree GLBs | Project assets | TBD/verify before external reuse | `public/3d/site_trees_*.glb` | Site context vegetation | File present; license metadata should be confirmed |

## Not performed in this pass (honest)
- No new PBR texture sets were downloaded/sourced.
- No new photogrammetry scans were captured.
- No new Cycles material bake renders were produced in this CLI pass.
- Existing material names in code were not fully audited against physical texture maps.

## Required next steps for full Phase 6/7 compliance
1. Inventory every material used by the Blender scene and web renderer.
2. Replace flat/procedural-only critical surfaces with licensed PBR texture sets (albedo/normal/roughness/metallic/height/AO as appropriate).
3. Record per-texture resolution, color space, and UV/tiling validation.
4. Produce Cycles reference renders for material approval on RTX GPU.
5. Update this document with per-material provenance rows.
