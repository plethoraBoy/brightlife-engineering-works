"""Texture baking: Ambient Occlusion and lightmap via Cycles.

Bakes per-material diffuse maps with AO multiplied in (matching the web
GLTF workflow where glTF has no lightmap slot). Outputs are written to
``assets/baked/`` and embedded into the GLB by the exporter.

Requires Blender built with Cycles. All paths are config-driven.
"""

from __future__ import annotations

import bpy

from config import ASSETS_BAKED, RENDER_RESOLUTION_X, RENDER_RESOLUTION_Y

__all__ = ["bake_ao", "bake_lightmap", "bake_all", "bake_status"]


def _cycles_available() -> bool:
    return "CYCLES" in {e.name for e in bpy.types.RenderEngine.__subclasses__()}


def _setup_bake_engine() -> None:
    if not _cycles_available():
        raise RuntimeError("Cycles render engine not available in this Blender build")
    bpy.context.scene.render.engine = "CYCLES"
    bpy.context.scene.cycles.device = "GPU" if bpy.context.preferences.addons.get("cycles") else "CPU"


def _new_image(name: str, width: int, height: int) -> bpy.types.Image:
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    return bpy.data.images.new(name, width=width, height=height, alpha=False)


def bake_ao(objects: list[bpy.types.Object] | None = None, width: int = 1024, height: int = 1024) -> str:
    """Bake ambient occlusion for the given objects (or all meshes).

    Returns the path to the written PNG.
    """
    _setup_bake_engine()
    if objects is None:
        objects = [o for o in bpy.data.objects if o.type == "MESH"]

    img = _new_image("Bake_AO", width, height)
    ASSETS_BAKED.mkdir(parents=True, exist_ok=True)
    out = ASSETS_BAKED / "ao.png"

    # Assign an AO image node to each material so bake targets exist.
    for obj in objects:
        if obj.type != "MESH":
            continue
        for slot in obj.material_slots:
            mat = slot.material
            if mat is None or not mat.use_nodes:
                continue
            nt = mat.node_tree
            ao = nt.nodes.new("ShaderNodeTexImage")
            ao.name = "BakeAO"
            ao.image = img
            nt.links.new(ao.outputs["Color"], bsdf_input(nt, "Emission"))

    bpy.context.view_layer.objects.active = objects[0] if objects else None
    bpy.context.scene.cycles.bake_type = "AO"
    bpy.context.scene.cycles.bake_margin = 16
    bpy.ops.object.bake(type="AO")
    img.save_render(str(out))
    return str(out)


def bake_lightmap(objects: list[bpy.types.Object] | None = None, width: int = 2048, height: int = 2048) -> str:
    """Bake a combined direct+indirect lightmap.

    Returns the path to the written PNG.
    """
    _setup_bake_engine()
    if objects is None:
        objects = [o for o in bpy.data.objects if o.type == "MESH"]

    img = _new_image("Bake_Lightmap", width, height)
    ASSETS_BAKED.mkdir(parents=True, exist_ok=True)
    out = ASSETS_BAKED / "lightmap.png"

    for obj in objects:
        if obj.type != "MESH":
            continue
        for slot in obj.material_slots:
            mat = slot.material
            if mat is None or not mat.use_nodes:
                continue
            nt = mat.node_tree
            lm = nt.nodes.new("ShaderNodeTexImage")
            lm.name = "BakeLightmap"
            lm.image = img
            nt.links.new(lm.outputs["Color"], bsdf_input(nt, "Emission"))

    bpy.context.view_layer.objects.active = objects[0] if objects else None
    bpy.context.scene.cycles.bake_type = "COMBINED"
    bpy.context.scene.cycles.bake_margin = 16
    bpy.ops.object.bake(type="COMBINED")
    img.save_render(str(out))
    return str(out)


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

