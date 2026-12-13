"""End-to-end Blender automation pipeline.

Coordinate the full asset-production workflow:

    1. sculta_runner      — generate engineering component GLBs (Sculta)
    2. import_assets      — import GLBs into Blender collections
    3. asset_validator    — validate watertightness / bounds
    4. material_library   — PBR materials
    5. material_assignment — assign materials to imported objects
    6. uv_mapping         — generate UVs where missing
    7. texture_baking     — AO / lightmap bakes (Cycles)
    8. scene_assembly     — units + scene layout
    9. lighting           — day/evening lights
    10. camera            — hero + system cameras
    11. cycles_renderer   — hero stills + sequences
    12. glb_exporter      — multi-LOD GLB export
    13. web_optimizer     — optional Draco/meshopt/KTX2 pass

Run with Blender:

    blender -b --factory-startup --python blender/scripts/pipeline.py

Environment variables (see config.py) override tools/paths.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

# Ensure the scripts package is importable when Blender adds this file's dir.
sys.path.insert(0, str(Path(__file__).resolve().parent))

import sculta_runner
import import_assets
import asset_validator
import material_assignment
import uv_mapping
import texture_baking
import scene_assembly
import lighting
import camera
import cycles_renderer
import render_sequence
import glb_exporter
import web_optimizer
from config import ASSETS_HDRI, PUBLIC_3D


def run(
    sculta_export: bool = True,
    bake_maps: bool = True,
    render_stills: bool = True,
    export_glb: bool = True,
    blend_path: Path | None = None,
) -> dict:
    """Execute the full pipeline. Returns a structured status dict."""
    status: dict = {"steps": {}, "errors": [], "artifacts": []}

    # 1. Sculta geometry generation
    if sculta_export:
        try:
            res = sculta_runner.export_all()
            status["steps"]["sculta"] = res
            status["artifacts"].extend(
                f"public/3d/sculta/{k}.glb" for k in res if "error" not in res[k]
            )
        except Exception as exc:  # noqa: BLE001
            status["errors"].append(f"sculta: {exc}")

    # 2. Import Sculta assets into Blender
    try:
        imported = import_assets.import_all()
        status["steps"]["import"] = {k: len(v) for k, v in imported.items()}
    except Exception as exc:  # noqa: BLE001
        status["errors"].append(f"import: {exc}")

    # 3. Validate
    try:
        validation = asset_validator.validate_all()
        status["steps"]["validation"] = {
            k: {"valid": v.valid, "messages": v.messages} for k, v in validation.items()
        }
        invalid = [k for k, v in validation.items() if not v.valid]
        if invalid:
            status["errors"].append(f"invalid assets: {invalid}")
    except Exception as exc:  # noqa: BLE001
        status["errors"].append(f"validate: {exc}")

    # 4. Materials + assignment + UV
    try:
        assigned = material_assignment.assign_materials()
        status["steps"]["materials_assigned"] = len(assigned)
        unwrapped = uv_mapping.unwrap_all()
        status["steps"]["uv_unwrapped"] = unwrapped
    except Exception as exc:  # noqa: BLE001
        status["errors"].append(f"materials/uv: {exc}")

    # 5. Scene assembly + lighting + camera
    try:
        scene_counts = scene_assembly.assemble_scene(blend_path)
        status["steps"]["scene"] = scene_counts
        lighting.setup_day()
        camera.setup_hero_camera()
    except Exception as exc:  # noqa: BLE001
        status["errors"].append(f"scene/lighting/camera: {exc}")

    # 6. Texture baking (AO + lightmap)
    if bake_maps:
        try:
            bakes = texture_baking.bake_all()
            status["steps"]["baking"] = bakes
            status["artifacts"].extend(bakes.values())
        except Exception as exc:  # noqa: BLE001
            status["errors"].append(f"baking: {exc}")

    # 7. Render stills (Cycles)
    if render_stills:
        try:
            hdri = next(iter(ASSETS_HDRI.glob("*.hdr")), None)
            seqs = render_sequence.render_all_sequences(hdri=hdri)
            status["steps"]["render"] = seqs
            for group in seqs.values():
                status["artifacts"].extend(group.values())
        except Exception as exc:  # noqa: BLE001
            status["errors"].append(f"render: {exc}")

    # 8. GLB export (multi-LOD)
    if export_glb:
        try:
            lods = glb_exporter.export_lods()
            status["steps"]["glb_export"] = lods
            status["artifacts"].extend(lods.values())
        except Exception as exc:  # noqa: BLE001
            status["errors"].append(f"glb: {exc}")

    # 9. Web optimization (optional — graceful if tools missing)
    if export_glb:
        try:
            for lod_path in PUBLIC_3D.glob("building_lod*.glb"):
                if lod_path.name.endswith(".opt.glb"):
                    continue
                try:
                    out = web_optimizer.gltf_transform(lod_path)
                    status["artifacts"].append(out)
                except FileNotFoundError:
                    pass  # glTF Transform not installed — skip
                except RuntimeError:
                    pass  # non-fatal
        except Exception as exc:  # noqa: BLE001
            status["errors"].append(f"optimize: {exc}")

    status["ok"] = not status["errors"]
    return status


def main() -> None:
    # Blender passes args after '--'; parse our flags.
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    sculta_export = True
    bake_maps = True
    render_stills = True
    export_glb = True
    blend_path = None
    for arg in argv:
        if arg.startswith("--sculta-export="):
            sculta_export = arg.split("=", 1)[1] not in ("0", "false", "False")
        elif arg.startswith("--bake-maps="):
            bake_maps = arg.split("=", 1)[1] not in ("0", "false", "False")
        elif arg.startswith("--render-stills="):
            render_stills = arg.split("=", 1)[1] not in ("0", "false", "False")
        elif arg.startswith("--export-glb="):
            export_glb = arg.split("=", 1)[1] not in ("0", "false", "False")
        elif arg.startswith("--blend="):
            blend_path = Path(arg.split("=", 1)[1])
    result = run(
        sculta_export=sculta_export,
        bake_maps=bake_maps,
        render_stills=render_stills,
        export_glb=export_glb,
        blend_path=blend_path,
    )
    print(json.dumps(result, indent=2))
    sys.exit(0 if result["ok"] else 1)


if __name__ == "__main__":
    main()
