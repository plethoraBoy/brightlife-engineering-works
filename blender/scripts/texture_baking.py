"""Texture baking: Ambient Occlusion and lightmap via Cycles.

Each mesh is baked into its OWN image. Baking every mesh sequentially into
one shared atlas overwrites itself (Smart UV islands overlap), which
produced near-black diffuse maps in the legacy bake; that multiply step has
been removed. Outputs are written per object to ``assets/baked/`` for
inspection; the web scene derives shading from lights, the HDRI
environment and screen-space AO instead of baked multiplies.

Requires Blender built with Cycles. All paths are config-driven.
"""

from __future__ import annotations

import bpy

from config import ASSETS_BAKED, RENDER_RESOLUTION_X, RENDER_RESOLUTION_Y

__all__ = ["bake_ao", "bake_lightmap", "bake_all", "bake_status"]


def _cycles_available() -> bool:
    return any(
        getattr(engine, "bl_idname", "") == "CYCLES"
        for engine in bpy.types.RenderEngine.__subclasses__()
    )


def _setup_bake_engine() -> None:
    if not _cycles_available():
        raise RuntimeError("Cycles render engine not available in this Blender build")
    bpy.context.scene.render.engine = "CYCLES"
    bpy.context.scene.cycles.device = "GPU" if bpy.context.preferences.addons.get("cycles") else "CPU"


def _new_image(name: str, width: int, height: int) -> bpy.types.Image:
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    return bpy.data.images.new(name, width=width, height=height, alpha=False)


def _safe_name(name: str) -> str:
    return "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in name)


def _bake_per_object(
    objects: list[bpy.types.Object], bake_type: str, prefix: str, width: int, height: int
) -> str:
    """Bake each mesh into its own image, restoring original materials."""
    _setup_bake_engine()
    ASSETS_BAKED.mkdir(parents=True, exist_ok=True)
    written = 0
    for obj in objects:
        if obj.type != "MESH":
            continue
        img = _new_image(f"Bake_{prefix}_{_safe_name(obj.name)}", width, height)
        bake_mat = bpy.data.materials.new(f"BakeTarget_{prefix}_{_safe_name(obj.name)}")
        bake_mat.use_nodes = True
        tex = bake_mat.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = img
        bake_mat.node_tree.nodes.active = tex

        original_mats = list(obj.data.materials)
        obj.data.materials.clear()
        obj.data.materials.append(bake_mat)
        try:
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.context.scene.cycles.bake_type = bake_type
            bpy.context.scene.cycles.bake_margin = 16
            bpy.ops.object.bake(type=bake_type)
            img.save_render(str(ASSETS_BAKED / f"{prefix}_{_safe_name(obj.name)}.png"))
            written += 1
        finally:
            obj.data.materials.clear()
            for mat in original_mats:
                obj.data.materials.append(mat)
            bpy.data.materials.remove(bake_mat, do_unlink=True)
    return str(ASSETS_BAKED) if written else str(ASSETS_BAKED)


def bake_ao(objects: list[bpy.types.Object] | None = None, width: int = 1024, height: int = 1024) -> str:
    """Bake ambient occlusion per mesh. Returns the output directory."""
    if objects is None:
        objects = [o for o in bpy.data.objects if o.type == "MESH"]
    return _bake_per_object(objects, "AO", "ao", width, height)


def bake_lightmap(objects: list[bpy.types.Object] | None = None, width: int = 2048, height: int = 2048) -> str:
    """Bake a combined direct+indirect lightmap per mesh.

    Returns the output directory.
    """
    if objects is None:
        objects = [o for o in bpy.data.objects if o.type == "MESH"]
    return _bake_per_object(objects, "COMBINED", "lightmap", width, height)


def bsdf_input(nt: bpy.types.NodeTree, socket: str) -> bpy.types.NodeSocket:
    """Find an input socket on the Principled BSDF by name."""
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        raise RuntimeError("No Principled BSDF in node tree")
    return bsdf.inputs[socket]


def bake_all(objects: list[bpy.types.Object] | None = None) -> dict[str, str]:
    """Bake AO and lightmap. Returns {map_type: path}."""
    return {"ao": bake_ao(objects), "lightmap": bake_lightmap(objects)}


def bake_status() -> dict[str, bool]:
    """Report bake capability."""
    return {"cycles": _cycles_available()}


if __name__ == "__main__":  # pragma: no cover
    print(bake_status())
    print(bake_all())

