# Geometry & GLB Optimization Report

Date: 2026-03-12

## Blender geometry inspection (actual)

Inspected with `blender/scripts/inspect_scene.py` on `blender/source.blend`:

- 3,977 objects total: 3,957 MESH, 17 EMPTY, 1 CAMERA, 1 FONT, 1 LIGHT.
- 796,132 triangles across mesh objects.
- Named collections: Balconies, Collection, Glazing, MEP, Site, Structure, Trees.
- 43 materials, 20 images.

## Changes made

- No destructive geometry edits were made to the source model. The existing
  architectural geometry was preserved (project rule: do not overwrite source
  assets with incomplete edits).
- Texture links were repaired (`blender/scripts/relink_textures.py`), which
  restores material appearance without changing topology.
- A new production blend was saved as `blender/production/source-v2.blend`;
  `blender/source.blend` is untouched.

## GLB validation (actual result)

Command: `npm run validate:glb`

```
Validated 50 GLBs (42 registry paths)
Total GLB bytes: 19858588
Total indexed triangles (all files): 1772266
Extensions: EXT_texture_webp×1, KHR_draco_mesh_compression×7,
KHR_materials_emissive_strength×13, KHR_texture_transform×7,
KHR_texture_basisu×6
GLB validation passed.
```

No GLB exports were regenerated in this pass (the Blender pipeline's export
stage was not run, to avoid overwriting verified web assets). All existing
GLBs validate.

## Remaining opportunities

- Re-export LODs after any future geometry change and re-run validation.
- Measure draw calls / texture memory in the running scene before further
  optimization; do not decimate blindly.
- UV/tiling validation per material after the texture relink.
