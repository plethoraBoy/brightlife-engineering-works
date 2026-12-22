"""Inspect the Brightlife Blender scene and Cycles GPU capability.

Run headless:
    blender -b --factory-startup --python blender/scripts/inspect_scene.py -- --blend=blender/source.blend
"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    blend = None
    for arg in argv:
        if arg.startswith("--blend="):
            blend = Path(arg.split("=", 1)[1])
    if blend is None:
        blend = Path(__file__).resolve().parent.parent / "source.blend"

    bpy.ops.wm.open_mainfile(filepath=str(blend))

    print("== SCENE ==")
    print("file:", blend)
    print("blender:", bpy.app.version_string)
    print("engine:", bpy.context.scene.render.engine)
    print("resolution:", bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y)
    print("camera:", bpy.context.scene.camera.name if bpy.context.scene.camera else None)

    print("== OBJECTS ==")
    print("objects:", len(bpy.data.objects))
    counts: dict[str, int] = {}
    for obj in bpy.data.objects:
        counts[obj.type] = counts.get(obj.type, 0) + 1
    print("by type:", counts)
    print("cameras:", [o.name for o in bpy.data.objects if o.type == "CAMERA"])
    print("collections:", [c.name for c in bpy.data.collections])
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    total_tris = 0
    for obj in meshes:
        mesh = obj.data
        mesh.calc_loop_triangles()
        total_tris += len(mesh.loop_triangles)
    print("mesh objects:", len(meshes), "total triangles:", total_tris)
    print("materials:", len(bpy.data.materials))
    print("images:", len(bpy.data.images))

    print("== CYCLES DEVICES ==")
    addon = bpy.context.preferences.addons.get("cycles")
    if addon is None:
        print("cycles addon not found")
    else:
        prefs = addon.preferences
        for backend in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
            try:
                prefs.compute_device_type = backend
            except Exception as exc:  # noqa: BLE001
                print(f"{backend}: unavailable ({exc})")
                continue
            try:
                prefs.refresh_devices()
            except Exception as exc:  # noqa: BLE001
                print(f"{backend}: refresh failed ({exc})")
                continue
            devices = [(d.name, d.type, d.use) for d in getattr(prefs, "devices", [])]
            print(f"{backend}: {devices}")
            break


if __name__ == "__main__":
    main()
