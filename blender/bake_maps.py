"""Bake AO + sun/sky lightmap (+ multiplied diffuse) for the LOD0 GLB.

Input: an exported (merged-by-material) GLB from build_building.py.
Smart-UV projects every mesh, bakes:
  1. AO (2048) into one shared image
  2. Lightmap (2048): white-material override + COMBINED bake under
     sun + HDRI world, so it holds lighting only (no albedo)
  3. Per-material DIFFUSE bakes of albedo at 1024, which become the new
     base-color textures. The AO/lightmap images above are saved for
     inspection only and are NOT multiplied in: one shared atlas baked by
     every mesh overwrites itself (Smart UV islands overlap), which
     produced near-black diffuse atlases. Web shading comes from scene
     lights, HDRI environment and screen-space AO instead.
Normal bake is intentionally skipped: after merge there is no separate
high/low pair to bake from (bevel detail remains geometric in LOD0).

Usage:
  blender -b --factory-startup --python blender/bake_maps.py -- \
    --in <raw.glb> --out <baked.glb> --hdri <hdr> --baked-dir <dir> [--gpu]
"""

import os
import sys
import time

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


IN_GLB = opt("--in")
OUT_GLB = opt("--out")
HDRI = opt("--hdri", "")
BAKED_DIR = opt("--baked-dir", "assets/baked")
os.makedirs(BAKED_DIR, exist_ok=True)

failures = []


def set_prop(obj, name, value):
    try:
        setattr(obj, name, value)
        return True
    except Exception:  # noqa: BLE001
        return False


# --- scene / cycles setup -------------------------------------------------
scene = bpy.context.scene
scene.render.engine = "CYCLES"
if "--gpu" in argv:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dtype in ("OPTIX", "CUDA", "HIP", "METAL"):
        try:
            prefs.compute_device_type = dtype
            break
        except Exception:  # noqa: BLE001
            continue
    if hasattr(prefs, "refresh_devices"):
        prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = dev.type != "CPU"
    scene.cycles.device = "GPU"
    print("BAKE_CYCLES_GPU", prefs.compute_device_type)
else:
    scene.cycles.device = "CPU"
scene.cycles.use_denoising = False

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=IN_GLB)
print("IMPORTED", IN_GLB)

# Sun + HDRI world for lightmap/AO
sun_data = bpy.data.lights.new("BakeSun", "SUN")
sun_data.energy = 3.0
sun_data.angle = 0.01
sun = bpy.data.objects.new("BakeSun", sun_data)
sun.location = (28, -34, 42)
from mathutils import Vector

sun.rotation_euler = (Vector((0, 0, 8)) - Vector((28, -34, 42))).to_track_quat("-Z", "Y").to_euler()
bpy.context.collection.objects.link(sun)

world = bpy.data.worlds.new("BakeWorld")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
for n in list(wn):
    wn.remove(n)
wout = wn.new("ShaderNodeOutputWorld")
bg = wn.new("ShaderNodeBackground")
bg.inputs["Strength"].default_value = 0.6
if HDRI and os.path.exists(HDRI):
    env = wn.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(HDRI)
    wl.new(env.outputs["Color"], bg.inputs["Color"])
    print("BAKE_HDRI_ACTIVE", HDRI)
else:
    sky = wn.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_elevation = 0.9
    wl.new(sky.outputs[0], bg.inputs["Color"])
    print("BAKE_HDRI_FALLBACK_NISHITA")
wl.new(bg.outputs[0], wout.inputs["Surface"])

meshes = [o for o in scene.objects if o.type == "MESH"]
print(f"MESHES {len(meshes)}")

# --- Smart UV --------------------------------------------------------------
t0 = time.time()
for obj in meshes:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    try:
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.003)
    except Exception as exc:  # noqa: BLE001
        failures.append(f"smart_uv:{obj.name}:{exc}")
    bpy.ops.object.mode_set(mode="OBJECT")
print(f"SMART_UV_DONE s={time.time() - t0:.0f} failures={len(failures)}")


def new_image(name, size):
    img = bpy.data.images.new(name, size, size, alpha=False)
    img.alpha_mode = "NONE"
    return img


def bake_material(target_img):
    mat = bpy.data.materials.new("BakeTarget")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = target_img
    mat.node_tree.nodes.active = tex
    return mat


def bake_objects(objs, bake_type, samples):
    cycles = scene.cycles
    set_prop(cycles, "bake_type", bake_type)
    set_prop(cycles, "samples", samples)
    set_prop(cycles, "use_pass_direct", True)
    set_prop(cycles, "use_pass_indirect", True)
    set_prop(cycles, "use_pass_color", True)
    for prop in ("margin", "bake_margin"):
        if set_prop(cycles, prop, 16):
            break
    for obj in objs:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.bake(type=bake_type)


def save_image(img, filename):
    img.filepath_raw = os.path.join(BAKED_DIR, filename)
    img.file_format = "PNG"
    img.save()
    print(f"SAVED {filename} {img.size[0]}x{img.size[1]}")


# --- 1. AO -----------------------------------------------------------------
t0 = time.time()
ao_img = new_image("BakedAO", 2048)
ao_mat = bake_material(ao_img)
orig_mats = {}
for obj in meshes:
    orig_mats[obj.name] = list(obj.data.materials)
    obj.data.materials.clear()
    obj.data.materials.append(ao_mat)
try:
    bake_objects(meshes, "AO", 32)
    save_image(ao_img, "ao.png")
    print(f"BAKE_AO_DONE s={time.time() - t0:.0f}")
except Exception as exc:  # noqa: BLE001
    failures.append(f"ao:{exc}")
    print(f"BAKE_AO_FAILED {exc}")
for obj in meshes:
    obj.data.materials.clear()
    for m in orig_mats[obj.name]:
        obj.data.materials.append(m)

# --- 2. Lightmap (white override, COMBINED) --------------------------------
t0 = time.time()
lm_img = new_image("BakedLight", 2048)
white = bpy.data.materials.new("BakeWhite")
white.use_nodes = True
white.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1, 1, 1, 1)
white.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
lm_mat = bake_material(lm_img)
# bake target must live in the material used for baking: add tex node to white
lm_tex = white.node_tree.nodes.new("ShaderNodeTexImage")
lm_tex.image = lm_img
white.node_tree.nodes.active = lm_tex
for obj in meshes:
    obj.data.materials.clear()
    obj.data.materials.append(white)
try:
    bake_objects(meshes, "COMBINED", 32)
    save_image(lm_img, "lightmap.png")
    print(f"BAKE_LIGHTMAP_DONE s={time.time() - t0:.0f}")
except Exception as exc:  # noqa: BLE001
    failures.append(f"lightmap:{exc}")
    print(f"BAKE_LIGHTMAP_FAILED {exc}")
for obj in meshes:
    obj.data.materials.clear()
    for m in orig_mats[obj.name]:
        obj.data.materials.append(m)

# --- 3. Per-material diffuse multiply bakes --------------------------------
SKIP_MATS = {"GlassArch", "LampPanel", "Screen", "PortLED"}
t0 = time.time()
unique_mats = []
for obj in meshes:
    for m in orig_mats[obj.name]:
        if m and m not in unique_mats and m.name not in SKIP_MATS and m.use_nodes:
            if any(n.type == "BSDF_PRINCIPLED" for n in m.node_tree.nodes):
                unique_mats.append(m)
print(f"TEXTURED_MATERIALS {len(unique_mats)}")
for mat in unique_mats:
    label = mat.name.replace(" ", "_")
    diff_img = new_image(f"BakedDiff_{label}", 1024)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    base_in = bsdf.inputs["Base Color"]
    src_node, src_socket = None, None
    for link in links:
        if link.to_node == bsdf and link.to_socket == base_in:
            src_node, src_socket = link.from_node, link.from_socket
            links.remove(link)
            break
    ao_tex = nodes.new("ShaderNodeTexImage")
    ao_tex.image = ao_img
    lm_tex2 = nodes.new("ShaderNodeTexImage")
    lm_tex2.image = lm_img
    mix1 = nodes.new("ShaderNodeMixRGB")
    mix1.blend_type = "MULTIPLY"
    # Fac 0 = albedo pass-through. See module docstring: multiplying the
    # shared AO/lightmap atlases here produced black diffuse textures.
    mix1.inputs["Fac"].default_value = 0.0
    mix2 = nodes.new("ShaderNodeMixRGB")
    mix2.blend_type = "MULTIPLY"
    mix2.inputs["Fac"].default_value = 0.0
    if src_socket is not None:
        links.new(src_socket, mix1.inputs["Color1"])
    else:
        mix1.inputs["Color1"].default_value = base_in.default_value
    links.new(ao_tex.outputs["Color"], mix1.inputs["Color2"])
    links.new(mix1.outputs["Color"], mix2.inputs["Color1"])
    links.new(lm_tex2.outputs["Color"], mix2.inputs["Color2"])
    links.new(mix2.outputs["Color"], base_in)
    target_tex = nodes.new("ShaderNodeTexImage")
    target_tex.image = diff_img
    nodes.active = target_tex
    objs_for_mat = [o for o in meshes if mat in orig_mats[o.name]]
    cycles = scene.cycles
    set_prop(cycles, "bake_type", "DIFFUSE")
    set_prop(cycles, "samples", 16)
    set_prop(cycles, "use_pass_direct", False)
    set_prop(cycles, "use_pass_indirect", False)
    set_prop(cycles, "use_pass_color", True)
    set_prop(cycles, "use_clear", True)
    try:
        for obj in objs_for_mat:
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            # ensure target node is active in this material
            nodes.active = target_tex
            bpy.ops.object.bake(type="DIFFUSE")
        save_image(diff_img, f"diffuse_{label}.png")
        # swap base color to the baked diffuse, drop multiply chain
        for link in list(links):
            if link.to_node == bsdf:
                links.remove(link)
        links.new(target_tex.outputs["Color"], base_in)
        print(f"BAKE_DIFFUSE_DONE {label} objs={len(objs_for_mat)}")
    except Exception as exc:  # noqa: BLE001
        failures.append(f"diffuse:{label}:{exc}")
        print(f"BAKE_DIFFUSE_FAILED {label} {exc}")
    finally:
        for n in (mix1, mix2, ao_tex, lm_tex2):
            try:
                nodes.remove(n)
            except Exception:  # noqa: BLE001
                pass
print(f"BAKE_DIFFUSE_ALL_DONE s={time.time() - t0:.0f}")

print("NORMAL_BAKE_SKIPPED no high/low pair after merge (bevel detail remains geometric)")

# --- Export ------------------------------------------------------------------
bpy.ops.object.select_all(action="DESELECT")
for obj in scene.objects:
    if obj.type not in ("CAMERA", "LIGHT"):
        obj.select_set(True)
for kwargs in (dict(export_image_format="JPEG", export_image_quality=80), dict()):
    try:
        bpy.ops.export_scene.gltf(
            filepath=OUT_GLB,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_materials="EXPORT",
            **kwargs,
        )
        print(f"BAKED_EXPORTED {OUT_GLB}")
        break
    except TypeError:
        continue
print(f"BAKE_SUMMARY failures={len(failures)}")
for f in failures:
    print(f"BAKE_FAILURE {f}")
print("BAKE_DONE")
