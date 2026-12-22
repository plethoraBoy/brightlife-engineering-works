# Material & Asset Provenance

Date: 2026-03-12 (updated after texture relink)

## Policy
- Use only licensed, verifiable assets for textures/HDRIs/models.
- Never label procedural or AI-generated textures as photogrammetry scans.
- Record source, license, files, and intended use before adding new materials.

## Verified assets in this repo

| Asset | Source | License | Files | Intended use | Verification status |
|---|---|---|---|---|---|
| Kloppenheim 06 Pure Sky HDRI | Poly Haven (`kloppenheim_06_puresky`) | CC0 | `public/hdri/kloppenheim_06_puresky_1k.hdr`, `assets/hdri/kloppenheim_06_puresky.hdr` | Environment lighting/reflection/background | File present; CC0 per Poly Haven |
| Asphalt 01 (diffuse + roughness) | Poly Haven (`asphalt_01`) | CC0 | `assets/textures/polyhaven/asphalt_01_diff.jpg`, `asphalt_01_rough.jpg` | Site road surface | Downloaded 1k JPG from `dl.polyhaven.org`; relinked into blend |
| Brushed concrete (diffuse + roughness) | Poly Haven (`brushed_concrete`) | CC0 | `assets/textures/polyhaven/brushed_concrete_diff.jpg`, `_rough.jpg` | Concrete surfaces | Downloaded 1k JPG; relinked |
| Concrete floor 01 (diffuse) | Poly Haven (`concrete_floor_01`) | CC0 | `assets/textures/polyhaven/concrete_floor_01_diff.jpg` | Flooring/paving | Downloaded 1k JPG; relinked |
| Grey plaster (diffuse) | Poly Haven (`grey_plaster`) | CC0 | `assets/textures/polyhaven/grey_plaster_diff.jpg` | Wall plaster | Downloaded 1k JPG; relinked |
| Marble tiles (diffuse) | Poly Haven (`marble_tiles`) | CC0 | `assets/textures/polyhaven/marble_tiles_diff.jpg` | Interior finish | Downloaded 1k JPG; relinked |
| Oak wood planks (diffuse) | Poly Haven (`oak_wood_planks`) | CC0 | `assets/textures/polyhaven/oak_wood_planks_diff.jpg` | Wood finish | Downloaded 1k JPG; relinked |
| Painted plaster wall (diffuse) | Poly Haven (`painted_plaster_wall`) | CC0 | `assets/textures/polyhaven/painted_plaster_wall_diff.jpg` | Facade/interior plaster | Downloaded 1k JPG; relinked |
| Plastered wall (diffuse + roughness) | Poly Haven (`plastered_wall`) | CC0 | `assets/textures/polyhaven/plastered_wall_diff.jpg`, `_rough.jpg` | Facade plaster | Downloaded 1k JPG; relinked |
| Leaf mottle (procedural) | Project-authored (`blender/scripts/relink_textures.py`) | Project-owned | `assets/textures/project/leaf_mottle.jpg` | Tree canopy shading | Generated procedurally - **not** a scan |
| Leaf alpha (procedural) | Project-authored (`blender/scripts/relink_textures.py`) | Project-owned | `assets/textures/project/leaf_alpha.png` | Tree leaf cutout | Generated procedurally - **not** a scan |
| Neighbour-building baked textures (`nb1..6MatTex`) | Project pipeline bake | Project-owned | Packed inside `blender/production/source-v2.blend` | Context buildings | Packed; verified present |
| Building GLB exports | Generated from project Blender/Sculta pipeline | Project-authored | `public/3d/building_lod*.glb` | Real-time building model | Files present; validated by `npm run validate:glb` |
| Sculta component GLBs | Generated from Sculta scripts/components | Project geometry; Sculta tool GPL-3.0 | `public/3d/sculta/**/*.glb`, `sculta/components/**` | Engineering component visualization | Files present; validated |
| Tree GLBs | Project assets | Project-owned | `public/3d/tree_lod*.glb` | Site context vegetation | Files present |

## Relink procedure (executed)
1. `blender/scripts/relink_textures.py` regenerated the two missing leaf textures and repointed all 13 external images.
2. Saved as `blender/production/source-v2.blend` (original `blender/source.blend` untouched).
3. Result: `RELINKED: 13`, `MISSING: 0`.
4. Cycles renders use `source-v2.blend` (see `docs/3d/BLENDER-RENDER-REPORT.md`).

## Remaining limitations
- Only 1k JPG diffuse/roughness maps were restored; no normal/AO/displacement maps are present for these materials.
- Texture scale/UV tiling per material has not been individually re-validated after relink.
- Neighbouring context buildings use baked textures rather than sourced PBR sets.
