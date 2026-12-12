"""Derive decimated LOD GLBs from an exported GLB via Blender Decimate.

Copies the imported scene per ratio, applies a Decimate (collapse)
modifier to mesh copies, joins by (top-group, material), and exports.
Original imported objects are untouched.

Usage:
  blender -b --factory-startup --python blender/make_lods.py -- \
    --in <in.glb> --outdir <dir> --ratios lod1:0.27,lod2:0.07
"""

import os
import sys
from collections import defaultdict

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


IN_GLB = opt("--in")
OUTDIR = opt("--outdir", ".")
RATIOS = []
for part in opt("--ratios", "").split(","):
    if ":" in part:
        nm, rv = part.split(":", 1)
        RATIOS.append((nm.strip(), float(rv)))
os.makedirs(OUTDIR, exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=IN_GLB)
print(f"IMPORTED {IN_GLB}")

base_objects = list(bpy.data.objects)


def top_group_name(obj):
    p = obj.parent
    while p is not None and p.parent is not None:
        p = p.parent
    return p.name if p else ""


for lod_name, ratio in RATIOS:
    # Copy hierarchy
    copy_map = {}
    copies = []
    for obj in base_objects:
        if obj.type in ("CAMERA", "LIGHT"):
            continue
        c = obj.copy()
        if c.type == "MESH":
            c.data = obj.data.copy()
        bpy.context.collection.objects.link(c)
        copy_map[obj] = c
        copies.append(c)
    for obj in base_objects:
        c = copy_map.get(obj)
        if c is not None and obj.parent in copy_map:
            c.parent = copy_map[obj.parent]
            c.matrix_parent_inverse = obj.matrix_parent_inverse.copy()
    _copy_name_set = {c.name for c in copies}
    # Decimate mesh copies
    for c in copies:
        if c.type != "MESH":
            continue
        mod = c.modifiers.new("dec", "DECIMATE")
        mod.ratio = ratio
        try:
            mod.use_collapse_triangulate = True
        except Exception:  # noqa: BLE001
            pass
        bpy.ops.object.select_all(action="DESELECT")
        c.select_set(True)
        bpy.context.view_layer.objects.active = c
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception as exc:  # noqa: BLE001
            print(f"DECIMATE_SKIPPED {c.name} {exc}")
    # Join by (top group, material)
    groups = defaultdict(list)
    for c in copies:
        if c.type == "MESH":
            mat_name = c.data.materials[0].name if c.data.materials else ""
            groups[(top_group_name(c), mat_name)].append(c)
    for _key, members in groups.items():
        if len(members) < 2:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for m in members:
            m.select_set(True)
        bpy.context.view_layer.objects.active = members[0]
        try:
            bpy.ops.object.join()
        except Exception as exc:  # noqa: BLE001
            print(f"JOIN_SKIPPED {_key} {exc}")
    bpy.context.view_layer.update()
    # NOTE: join() deletes merged objects, so Python refs in `copies` go
    # stale. Re-resolve survivors by name (joined meshes keep active name).
    live = []
    for obj in bpy.data.objects:
        if obj.name in _copy_name_set:
            live.append(obj)
    # Count tris
    tris = 0
    for cc in live:
        if cc.type == "MESH":
            cc.data.calc_loop_triangles()
            tris += len(cc.data.loop_triangles)
    out_path = os.path.join(OUTDIR, f"{lod_name}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    for cc in live:
        if cc.type not in ("CAMERA", "LIGHT"):
            cc.select_set(True)
    try:
        bpy.ops.export_scene.gltf(
            filepath=out_path, export_format="GLB", use_selection=True,
            export_apply=False, export_yup=True, export_materials="EXPORT",
        )
    except TypeError:
        bpy.ops.export_scene.gltf(
            filepath=out_path, export_format="GLB", use_selection=True,
            export_apply=False, export_yup=True,
        )
    print(f"LOD_EXPORTED {out_path} tris={tris} ratio={ratio}")
    # Delete copies by name (originals untouched; refs may be stale post-join)
    for nm in list(_copy_name_set):
        obj = bpy.data.objects.get(nm)
        if obj is not None:
            bpy.data.objects.remove(obj, do_unlink=True)

print("MAKE_LODS_DONE")
