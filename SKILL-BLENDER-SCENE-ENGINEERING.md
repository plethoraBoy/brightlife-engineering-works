# Skill: Blender Scene Engineering — Brightlife Engineering Works

Purpose: Author, assemble and export the Blender building scene using the
Python automation pipeline under `blender/scripts/`. Blender remains the
primary environment for architecture, materials, baking and Cycles rendering.

## Pipeline (order matters)

1. `sculta/scripts/sculta_runner.py` — generate engineering component GLBs (Sculta)
2. `sculta/scripts/import_assets.py` — import GLBs into discipline collections
3. `sculta/scripts/asset_validator.py` — validate watertight / bounds
4. `sculta/scripts/material_library.py` / `material_assignment.py` — PBR materials
5. `sculta/scripts/uv_mapping.py` — generate UVs where missing
6. `sculta/scripts/scene_assembly.py` — units (metres) + layout
7. `sculta/scripts/lighting.py` — day/evening sun + fill + rim
8. `sculta/scripts/camera.py` — hero + system cameras matching web grid
9. `sculta/scripts/texture_baking.py` — AO / lightmap bakes (Cycles)
10. `sculta/scripts/cycles_renderer.py` — hero + sequence stills
11. `sculta/scripts/glb_exporter.py` — LOD0/LOD1/LOD2 GLB export

## Coordinate convention (critical — must match web)

- Blender: x = width, y = depth (front facade at -Y), z = up.
- glTF/Y-up web: maps to (x, z, -y); front faces +Z.
- Building grid: 16m x 11m, floor height 3.2m, floors floor_0..floor_5,
  roof, basement, site. Must match `src/three/BuildingModel.tsx`.

## Commands

```
# Full pipeline (Sculta + Blender)
python blender/run_pipeline.py

# Sculta components only
python blender/scripts/sculta_runner.py --all

# Blender pipeline only (import, materials, bake, render, export)
blender -b --factory-startup --python blender/scripts/pipeline.py
```

## Validation rules

- Every imported Sculta component: WT=ok, NM=0 (watertight, non-manifold=0).
- Bounds < 50m per object.
- Named collections per discipline; no unnamed geometry.
- GLB export preserves floor-group hierarchy (`--flatten false` equivalent:
  never merge floor_0..floor_5, roof, basement, site).

## Never do

- Do not flatten the building hierarchy (breaks exploded/x-ray modes).
- Do not overwrite source .blend or exported GLBs with incomplete exports.
- Do not bake normal maps without a high/low pair (mark BLOCKED, log error).
