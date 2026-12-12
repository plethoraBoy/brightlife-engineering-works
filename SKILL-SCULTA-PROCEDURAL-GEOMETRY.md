# Skill: Sculta Procedural Geometry — Brightlife Engineering Works

Purpose: Author engineering component geometry with Sculta (pure-Rust
geometry engine, GPL-3.0), validate it, and export watertight GLBs for
Blender import and Three.js runtime use.

## Architecture boundary (final)

- RUST = SCULTA GEOMETRY ENGINE — procedural components only.
- Sculta does NOT replace Blender (no baking, no photoreal rendering).
- Do not rewrite Blender automation in Rust; do not rewrite Sculta in Python.

## Component library (42 components, 6 disciplines)

`sculta/components/<discipline>/<name>.sculta` — each is a strict
Sculta-Pipe script with `units("mm")`, meaningful dimensions, bevels, named
parts, PBR materials, watertight topology.

| Discipline | Components |
| --- | --- |
| electrical | distribution_board, switchgear, circuit_breaker, junction_box, cable_tray, conduit_fitting, mounting_bracket |
| security | dome_camera, bullet_camera, camera_bracket, access_reader, door_controller, security_enclosure |
| network | server_cabinet, network_rack, ethernet_switch, patch_panel, fibre_distribution, cable_manager, structured_route |
| fire | smoke_detector, heat_detector, manual_call_point, alarm_sounder, fire_panel, sprinkler_head, sprinkler_pipe, emergency_luminaire |
| automation | controller, sensor_housing, smart_switch, panel, control_equipment, mounting_hardware |
| mep | hvac_duct, duct_fitting, ventilation_component, water_pipe, pipe_bend, pipe_valve, pump, mechanical_support |

## Commands

```
# Export one component
npx -y sculta-3d eval --strict --out public/3d/sculta/<disc>/<name>.glb sculta/components/<disc>/<name>.sculta

# Export all (via pipeline)
python blender/scripts/sculta_runner.py --all

# Version
npx -y sculta-3d --version   # 0.4.6
```

## Validation rules (never silently accept invalid geometry)

- Strict mode (`--strict`): exits code 3 on invalid boolean output.
- `WT=ok` (watertight), `NM=0` (no non-manifold edges), `B=0` (no bad edges).
- Dimension check: match the stated millimetre dims in each `.sculta` file.
- GLB export valid: loads in Three.js GLTFLoader, single node, materials present.

## Materials (Sculta PBR factors → Blender library)

Set `metallic`/`roughness` in Sculta; Blender `material_library.py` maps
names to full principled-BSDF recipes (ior, transmission, alpha).

## Licensing

Sculta is GPL-3.0-or-later. The geometry WE author with it is ours; the
Sculta tool is licensed software. Document the distribution model before
shipping the executable as part of a proprietary deliverable.
