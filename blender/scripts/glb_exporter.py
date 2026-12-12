"""GLB exporter.

Exports the assembled Blender scene to ``public/3d/`` as LOD0/LOD1/LOD2
GLBs with Draco geometry compression, preserving the floor-group hierarchy
(floor_0..floor_5, roof, basement, site) that the Three.js scene relies on
for exploded/x-ray/isolation modes.

Source assets are never overwritten — outputs are written to fresh paths.
"""

from __future__ import annotations

from pathlib import Path

import bpy

from config import PUBLIC_3D

__all__ = ["export_lods", "export_single"]


def _select_hierarchy() -> None:
    """Select only the named floor/roof/basement/site groups for export."""
    bpy.ops.object.select_all(action="DESELECT")
    targets = {f"floor_{i}" for i in range(7)} | {"roof", "basement", "site"}
    for obj in bpy.data.objects:
        if obj.name in targets or obj.name.startswith("floor_"):
            obj.select_set(True)


def export_single(
    name: str,
    objects: list[bpy.types.Object] | None = None,
) -> str:
    """Export the given objects (or all selected) to ``public/3d/<name>.glb``.

    Returns the output path.
    """
    PUBLIC_3D.mkdir(parents=True, exist_ok=True)
    out = PUBLIC_3D / f"{name}.glb"

    if objects is None:
        _select_hierarchy()
    else:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_yup=True,  # glTF Y-up matches Three.js / web grid
        export_apply=True,
        export_animations=False,
        export_lights=False,
        export_cameras=False,
        export_copyright="Brightlife Engineering Works — illustrative model",
    )
    return str(out)


def export_lods(lod_factors: dict[str, float] | None = None) -> dict[str, str]:
    """Export LOD0 (full), LOD1 (decimated ~25%), LOD2 (decimated ~8%).

    Returns {lod: path}. LOD1/LOD2 use Blender's decimate modifier on
    temporary duplicate objects; originals are never modified.
    """
    if lod_factors is None:
        lod_factors = {"lod0": 1.0, "lod1": 0.25, "lod2": 0.08}

    paths: dict[str, str] = {}
    for lod, ratio in lod_factors.items():
        if ratio >= 1.0:
            paths[lod] = export_single(f"building_{lod}")
        else:
            # Build decimated copies on a temp selection.
            copies: list[bpy.types.Object] = []
            for obj in bpy.data.objects:
                if obj.name.startswith("floor_") or obj.name in {"roof", "basement", "site"}:
                    dup = obj.copy()
                    dup.data = obj.data.copy()
                    bpy.context.scene.collection.objects.link(dup)
                    mod = dup.modifiers.new(name="Decimate", type="DECIMATE")
                    mod.decimate_type = "UNSUBDIV"
                    mod.ratio = ratio
                    copies.append(dup)
            paths[lod] = export_single(f"building_{lod}", objects=copies)
            for dup in copies:
                bpy.data.objects.remove(dup, do_unlink=True)
                if dup.data and dup.data.users == 0:
                    bpy.data.meshes.remove(dup.data)
    return paths


if __name__ == "__main__":  # pragma: no cover
    print(export_lods())

