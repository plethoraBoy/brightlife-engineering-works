# Skill: GLB Asset Optimisation — Brightlife Engineering Works

Purpose: Export, compress and validate multi-LOD GLB deliverables for the
web Three.js scene, preserving floor-group hierarchy and never modifying
source assets.

## Export pipeline (`blender/scripts/glb_exporter.py`)

- LOD0: full detail (601,534 tris, ~5.0 MB Draco+KTX2)
- LOD1: decimated ~25% (150,037 tris, ~2.7 MB)
- LOD2: decimated ~8% (39,990 tris, ~1.6 MB)
- Trees: 3 LODs, GPU-instanced in web (42k / 15k / 5k tris)
- WebP fallback LOD0 (4.3 MB) for browsers without Draco/KTX2.

## glTF settings (critical)

- `export_yup=True` — glTF Y-up matches Three.js / web grid.
- `export_selected=True` — only floor/roof/basement/site hierarchy.
- `export_apply=True` — apply modifiers before export.
- Draco mesh compression level 7.
- **Never flatten** floor_0..floor_5, roof, basement, site (breaks exploded/x-ray).

## Validation

- glTF 2.0 valid (glTF Validator).
- All LODs load in Three.js GLTFLoader + DracoLoader + KTX2Loader.
- Floor group names match web matcher (optional `.001` suffix allowed from decimate).
- File-size report recorded in `docs/PERFORMANCE.md`.

## Commands

```
# Blender GLB export (inside Blender headless)
blender -b --factory-startup --python blender/scripts/glb_exporter.py

# Optional glTF Transform pass
npx -y @gltf-transform/cli optimize building_lod0.glb building_lod0.opt.glb \
  --draco.compressionLevel 7 --meshopt.compressionLevel 7
```

## Never do

- Never overwrite source .blend or exported GLBs with incomplete exports.
- Do not report optimised sizes without measuring actual transfer (gzip/brotli).
- Do not skip LOD validation on mobile (tier 4/5 uses LOD1/LOD2).
