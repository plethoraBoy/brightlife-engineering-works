"""UV generation for imported meshes that lack UVs.

Applies Smart UV Project or Box projection so baked maps and textures have
a coherent parameterisation. Records which objects were unwrapped.
"""

from __future__ import annotations

import bpy

__all__ = ["unwrap_object", "unwrap_all", "list_unwrapped"]


def unwrap_object(obj: bpy.types.Object, method: str = "SMART") -> bool:
    """Unwrap ``obj`` if it is a mesh without UV layers.

    Returns True if unwrapping was performed, False if skipped.
    """
    if obj.type != "MESH":
        return False
    mesh = obj.data
    if mesh.uv_layers:
        return False  # already has UVs
    # Enter edit mode and unwrap.
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    if method == "SMART":
        bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    else:
        bpy.ops.uv.cube_projection()
    bpy.ops.object.mode_set(mode="OBJECT")
    return True


def unwrap_all(objects: list[bpy.types.Object] | None = None) -> int:
    """Unwrap all mesh objects without UV layers. Returns count unwrapped."""
    if objects is None:
        objects = [o for o in bpy.data.objects if o.type == "MESH"]
    count = 0
    for obj in objects:
        if unwrap_object(obj):
            count += 1
    return count


def list_unwrapped() -> list[str]:
    """List mesh objects that still lack UV layers."""
    return [o.name for o in bpy.data.objects if o.type == "MESH" and not o.data.uv_layers]


if __name__ == "__main__":  # pragma: no cover
    n = unwrap_all()
    print(f"unwrapped {n} object(s); {len(list_unwrapped())} still without UVs")
