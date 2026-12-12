"""Brightlife illustrative building — Blender (Cycles-visually-checked) source.

Builds a 16m x 11m, ground + 5 upper floors + roof + basement model aligned
to the web grid (floor height 3.2, floors as named empties floor_0..floor_5,
roof, basement, site). Exports GLB for React Three Fiber.

Usage:
  blender -b --factory-startup --python build_building.py -- \
      --texdir <dir with Poly Haven CC0 jpgs> \
      --render-day <png> --render-evening <png> --glb <path.glb> [--no-render]

Coordinate convention (Blender): x = width, y = depth (front facade at -Y),
z = up. glTF export (Y-up) maps this to web (x, z, -y): front faces +Z.
All geometry is illustrative modelling authored by script; textures are
Poly Haven CC0 photographic maps. This is not a manufacturer-accurate model.
"""

import bpy
import math
import os
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


TEXDIR = opt("--texdir", r"C:\Users\Admin\AppData\Local\Temp\opencode\ph-textures")
RENDER_DAY = opt("--render-day", "")
RENDER_EVE = opt("--render-evening", "")
GLB_PATH = opt("--glb", "")
EVENING_ONLY = "--evening-only" in argv
DAY_ONLY = "--day-only" in argv

FLOOR_H = 3.2
FLOORS = 6
W = 16.0
D = 11.0


# -------------------------------------------------------------------------- #
# Scene reset
# -------------------------------------------------------------------------- #
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    pass  # orphan purge below handles leftovers
bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)


def tex_path(stem):
    p = os.path.join(TEXDIR, stem + ".jpg")
    return p if os.path.exists(p) else None


_IMG_CACHE = {}


def image_node(nodes, path, colorspace="sRGB", box=True, blend=0.25):
    node = nodes.new("ShaderNodeTexImage")
    if path:
        if path not in _IMG_CACHE:
            _IMG_CACHE[path] = bpy.data.images.load(path)
        node.image = _IMG_CACHE[path]
    node.extension = "REPEAT"
    if box:
        node.projection = "BOX"
        node.projection_blend = blend
    if colorspace == "Non-Color":
        node.image.colorspace_settings.name = "Non-Color"
    return node


def pbr_mat(name, diff=None, rough=None, scale=0.4, tint=(1, 1, 1), metallic=0.0, rough_base=0.9):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough_base
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    coord = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale, scale, scale)
    links.new(coord.outputs["Object"], mapping.inputs["Vector"])

    if diff:
        d = image_node(nodes, tex_path(diff))
        links.new(mapping.outputs["Vector"], d.inputs["Vector"])
        if tint != (1, 1, 1):
            mix = nodes.new("ShaderNodeMixRGB")
            mix.blend_type = "MULTIPLY"
            mix.inputs["Fac"].default_value = 1.0
            mix.inputs["Color1"].default_value = (*tint, 1)
            links.new(d.outputs["Color"], mix.inputs["Color2"])
            links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            links.new(d.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*tint, 1)

    if rough:
        r = image_node(nodes, tex_path(rough), colorspace="Non-Color")
        links.new(mapping.outputs["Vector"], r.inputs["Vector"])
        links.new(r.outputs["Color"], bsdf.inputs["Roughness"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.35
        bump.inputs["Distance"].default_value = 0.02
        links.new(r.outputs["Color"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def flat_mat(name, color, metallic=0.0, roughness=0.6, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def glass_mat():
    mat = bpy.data.materials.new("GlassArch")
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    transparent.inputs["Color"].default_value = (0.85, 0.92, 0.95, 1)
    glossy = nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Color"].default_value = (0.55, 0.68, 0.75, 1)
    glossy.inputs["Roughness"].default_value = 0.06
    fresnel = nodes.new("ShaderNodeFresnel")
    fresnel.inputs["IOR"].default_value = 1.5
    mix = nodes.new("ShaderNodeMixShader")
    links.new(fresnel.outputs["Fac"], mix.inputs["Fac"])
    links.new(transparent.outputs["BSDF"], mix.inputs[1])
    links.new(glossy.outputs["BSDF"], mix.inputs[2])
    links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def leaf_card_material():
    """Alpha-card leaf texture (generated PNG) for scattered foliage cards."""
    path = os.path.join(TEXDIR, "leaf_alpha.png")
    if not os.path.exists(path):
        import random as _random

        rng = _random.Random(4242)
        S = 512
        img = bpy.data.images.new("LeafAlpha", S, S, alpha=True)
        px = [0.0] * (S * S * 4)
        tones = [(0.13, 0.22, 0.08), (0.2, 0.3, 0.12), (0.26, 0.36, 0.15), (0.1, 0.17, 0.06)]
        for _ in range(130):
            cx, cy = rng.uniform(20, S - 20), rng.uniform(20, S - 20)
            rx, ry = rng.uniform(9, 24), rng.uniform(4, 9)
            tone = tones[rng.randrange(len(tones))]
            x0, x1 = max(0, int(cx - rx)), min(S - 1, int(cx + rx))
            y0, y1 = max(0, int(cy - ry)), min(S - 1, int(cy + ry))
            for yy in range(y0, y1 + 1):
                for xx in range(x0, x1 + 1):
                    if ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1.0:
                        i = (yy * S + xx) * 4
                        px[i], px[i + 1], px[i + 2], px[i + 3] = tone[0], tone[1], tone[2], 1.0
        img.pixels = px
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
    mat = bpy.data.materials.new("LeafCards")
    mat.use_nodes = True
    mat.blend_method = "CLIP"
    mat.alpha_threshold = 0.45
    mat.use_backface_culling = False
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.9
    itex = nodes.new("ShaderNodeTexImage")
    itex.image = _IMG_CACHE.get(path) or bpy.data.images.load(path)
    _IMG_CACHE[path] = itex.image
    links.new(itex.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(itex.outputs["Alpha"], bsdf.inputs["Alpha"])
    return mat


def leaf_mat():
    """Mottled leaf texture baked to an image file so it exports to glTF
    (procedural noise nodes do not). Generated once into TEXDIR."""
    leaf_path = os.path.join(TEXDIR, "leaf_mottle.jpg")
    if not os.path.exists(leaf_path):
        import random as _random

        rng = _random.Random(97)
        S = 512
        img = bpy.data.images.new("LeafMottle", S, S, alpha=False)
        px = [0.0] * (S * S * 4)
        tones = [(0.16, 0.24, 0.1), (0.22, 0.32, 0.13), (0.28, 0.38, 0.17), (0.12, 0.18, 0.07), (0.33, 0.42, 0.2)]
        for i in range(S * S):
            px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3] = 0.15, 0.22, 0.09, 1.0
        for _ in range(2600):
            cx, cy = rng.uniform(0, S), rng.uniform(0, S)
            rad = rng.uniform(3, 9)
            tone = tones[rng.randrange(len(tones))]
            x0, x1 = max(0, int(cx - rad)), min(S - 1, int(cx + rad))
            y0, y1 = max(0, int(cy - rad)), min(S - 1, int(cy + rad))
            for yy in range(y0, y1 + 1):
                for xx in range(x0, x1 + 1):
                    if (xx - cx) ** 2 + (yy - cy) ** 2 < rad * rad:
                        i = (yy * S + xx) * 4
                        px[i], px[i + 1], px[i + 2] = tone
        img.pixels = px
        img.filepath_raw = leaf_path
        img.file_format = "JPEG"
        img.save()
    return pbr_mat("LeafNoise", "leaf_mottle", None, scale=1.1, rough_base=0.95)


# Materials
M_PLASTER = pbr_mat("PlasterExt", "plastered_wall_diff", "plastered_wall_rough", scale=0.35, tint=(0.93, 0.9, 0.83))
M_PLASTER_INT = pbr_mat("PlasterInt", "painted_plaster_wall_diff", None, scale=0.5, tint=(0.98, 0.96, 0.9))
M_CONCRETE = pbr_mat("Concrete", "brushed_concrete_diff", "brushed_concrete_rough", scale=0.5, tint=(0.88, 0.86, 0.8))
M_CONC_FLOOR = pbr_mat("ConcreteFloor", "concrete_floor_01_diff", None, scale=0.35)
M_ASPHALT = pbr_mat("Asphalt", "asphalt_01_diff", "asphalt_01_rough", scale=0.22)
M_MARBLE = pbr_mat("MarbleTile", "marble_tiles_diff", None, scale=0.2, rough_base=0.35)
M_WOOD = pbr_mat("OakWood", "oak_wood_planks_diff", None, scale=0.6, rough_base=0.55)
M_GREY = pbr_mat("GreyPlaster", "grey_plaster_diff", None, scale=0.4, tint=(0.8, 0.79, 0.75))
M_ALU = flat_mat("Aluminium", (0.32, 0.34, 0.34), metallic=0.9, roughness=0.38)
M_STEEL = flat_mat("Steel", (0.55, 0.57, 0.57), metallic=0.9, roughness=0.32)
M_DARKMETAL = flat_mat("DarkMetal", (0.16, 0.17, 0.17), metallic=0.7, roughness=0.5)
M_GLASS = glass_mat()
M_WHITE_PAINT = flat_mat("PaintWhite", (0.9, 0.89, 0.86), roughness=0.65)
M_FABRIC = flat_mat("FabricOlive", (0.19, 0.23, 0.17), roughness=0.98)
M_FABRIC2 = flat_mat("FabricGrey", (0.27, 0.29, 0.28), roughness=0.98)
M_BLACK_PLASTIC = flat_mat("BlackPlastic", (0.08, 0.09, 0.09), roughness=0.55)
M_COPPER = flat_mat("Copper", (0.62, 0.36, 0.18), metallic=0.95, roughness=0.3)
M_RED = flat_mat("SignalRed", (0.55, 0.12, 0.08), roughness=0.5)
M_SCREEN = flat_mat("Screen", (0.05, 0.09, 0.1), roughness=0.35, emission=(0.3, 0.55, 0.55), emission_strength=0.9)
M_LAMP = flat_mat("LampPanel", (0.95, 0.92, 0.85), roughness=0.4, emission=(1.0, 0.85, 0.6), emission_strength=2.2)
M_LEAF = leaf_mat()
M_TRUNK = flat_mat("Trunk", (0.3, 0.22, 0.15), roughness=0.95)
M_SOLAR = flat_mat("SolarCell", (0.05, 0.1, 0.18), metallic=0.4, roughness=0.18)
M_TANK = flat_mat("WaterTank", (0.12, 0.13, 0.14), roughness=0.6)
M_CAR1 = flat_mat("CarSilver", (0.55, 0.58, 0.6), metallic=0.7, roughness=0.3)
M_CAR2 = flat_mat("CarMaroon", (0.07, 0.018, 0.015), metallic=0.7, roughness=0.32)
M_TYRE = flat_mat("Tyre", (0.05, 0.05, 0.05), roughness=0.9)
M_LINE = flat_mat("RoadLine", (0.85, 0.84, 0.8), roughness=0.7)


# -------------------------------------------------------------------------- #
# Geometry helpers
# -------------------------------------------------------------------------- #
def parent_to(obj, parent, keep_world=True):
    if parent is None:
        return obj
    obj.parent = parent
    if keep_world:
        bpy.context.view_layer.update()
        obj.matrix_parent_inverse = parent.matrix_world.inverted()
    else:
        from mathutils import Matrix

        obj.matrix_parent_inverse = Matrix.Identity(4)
    return obj


def empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    bpy.context.collection.objects.link(e)
    bpy.context.view_layer.update()
    return e


def box(name, loc, dims, mat, parent=None, bevel=0.015, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel and bevel > 0:
        bw = min(bevel, min(dims) * 0.38)
        if bw > 0.001:
            mod = o.modifiers.new("bev", "BEVEL")
            mod.width = bw
            mod.segments = 4
            wn = o.modifiers.new("wn", "WEIGHTED_NORMAL")
    if mat:
        o.data.materials.append(mat)
    if parent:
        parent_to(o, parent)
    return o


def cyl(name, loc, radius, depth, mat, parent=None, rot=(0, 0, 0), verts=20):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot
    )
    o = bpy.context.active_object
    o.name = name
    if mat:
        o.data.materials.append(mat)
    if parent:
        parent_to(o, parent)
    return o


def sphere(name, loc, radius, mat, parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=radius, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.shade_smooth()
    if mat:
        o.data.materials.append(mat)
    if parent:
        parent_to(o, parent)
    return o


# -------------------------------------------------------------------------- #
# Building
# -------------------------------------------------------------------------- #
site = empty("site")
basement = empty("basement", (0, 0, -0.35))

SILL, HEAD = 0.85, 2.35
CY = (SILL + HEAD) / 2
WH = HEAD - SILL


def wall_run(parent, axis, fixed, lo, hi, wins, door_gap=False, mat=None, zbase=0.0):
    """axis 'x': wall runs along X at y=fixed. axis 'y': runs along Y at x=fixed."""
    mat = mat or M_PLASTER
    length = hi - lo

    def seg(a, b, z0, z1, thick=0.18):
        if b - a < 0.05 or z1 - z0 < 0.05:
            return
        mid, ln, hh, zm = (a + b) / 2, b - a, z1 - z0, zbase + (z0 + z1) / 2
        if axis == "x":
            box("wall", (mid, fixed, zm), (ln, thick, hh), mat, parent, bevel=0.008)
        else:
            box("wall", (fixed, mid, zm), (thick, ln, hh), mat, parent, bevel=0.008)

    if door_gap:
        seg(lo, -1.35, 0, SILL)
        seg(1.35, hi, 0, SILL)
        seg(lo, hi, 2.5, FLOOR_H)
    else:
        seg(lo, hi, 0, SILL)
        seg(lo, hi, HEAD, FLOOR_H)
    cursor = lo
    for c in sorted(wins):
        w = 1.5 if axis == "x" else 1.4
        seg(cursor, c - w / 2, SILL, HEAD)
        # frame: head, sill rail, jambs, mullion, transom
        if axis == "x":
            box("fr", (c, fixed, zbase + CY + WH / 2), (w + 0.1, 0.09, 0.08), M_ALU, parent, bevel=0.005)
            box("fr", (c, fixed, zbase + CY - WH / 2), (w + 0.1, 0.09, 0.08), M_ALU, parent, bevel=0.005)
            box("fr", (c - w / 2, fixed, zbase + CY), (0.08, 0.09, WH), M_ALU, parent, bevel=0.005)
            box("fr", (c + w / 2, fixed, zbase + CY), (0.08, 0.09, WH), M_ALU, parent, bevel=0.005)
            box("fr", (c, fixed, zbase + CY), (0.055, 0.06, WH), M_ALU, parent, bevel=0.003)
            box("fr", (c, fixed, zbase + CY + 0.18), (w, 0.06, 0.05), M_ALU, parent, bevel=0.003)
            box("grille", (c, fixed, zbase + CY + 0.55), (w, 0.035, 0.04), M_ALU, parent, bevel=0.002)
            box("grille", (c, fixed, zbase + CY - 0.55), (w, 0.035, 0.04), M_ALU, parent, bevel=0.002)
            box("glass", (c, fixed, zbase + CY), (w, 0.03, WH), M_GLASS, parent, bevel=0)
            box("reveal", (c - w / 2 + 0.02, fixed, zbase + CY), (0.04, 0.34, WH), M_CONCRETE, parent, bevel=0.004)
            box("reveal", (c + w / 2 - 0.02, fixed, zbase + CY), (0.04, 0.34, WH), M_CONCRETE, parent, bevel=0.004)
            box("reveal", (c, fixed, zbase + CY + WH / 2 - 0.02), (w, 0.34, 0.04), M_CONCRETE, parent, bevel=0.004)
            box("sill", (c, fixed + (0.06 if fixed > 0 else -0.06), zbase + SILL - 0.03), (w + 0.26, 0.3, 0.07), M_CONCRETE, parent, bevel=0.01)
            box("lintel", (c, fixed + (0.03 if fixed > 0 else -0.03), zbase + HEAD + 0.07), (w + 0.2, 0.24, 0.13), M_CONCRETE, parent, bevel=0.01)
        else:
            box("fr", (fixed, c, zbase + CY + WH / 2), (0.09, w + 0.1, 0.08), M_ALU, parent, bevel=0.005)
            box("fr", (fixed, c, zbase + CY - WH / 2), (0.09, w + 0.1, 0.08), M_ALU, parent, bevel=0.005)
            box("fr", (fixed, c - w / 2, zbase + CY), (0.09, 0.08, WH), M_ALU, parent, bevel=0.005)
            box("fr", (fixed, c + w / 2, zbase + CY), (0.09, 0.08, WH), M_ALU, parent, bevel=0.005)
            box("fr", (fixed, c, zbase + CY), (0.06, 0.055, WH), M_ALU, parent, bevel=0.003)
            box("fr", (fixed, c, zbase + CY + 0.18), (0.06, w, 0.05), M_ALU, parent, bevel=0.003)
            box("grille", (fixed, c, zbase + CY + 0.55), (0.035, w, 0.04), M_ALU, parent, bevel=0.002)
            box("grille", (fixed, c, zbase + CY - 0.55), (0.035, w, 0.04), M_ALU, parent, bevel=0.002)
            box("glass", (fixed, c, zbase + CY), (0.03, w, WH), M_GLASS, parent, bevel=0)
            box("reveal", (fixed, c - w / 2 + 0.02, zbase + CY), (0.34, 0.04, WH), M_CONCRETE, parent, bevel=0.004)
            box("reveal", (fixed, c + w / 2 - 0.02, zbase + CY), (0.34, 0.04, WH), M_CONCRETE, parent, bevel=0.004)
            box("reveal", (fixed, c, zbase + CY + WH / 2 - 0.02), (0.34, w, 0.04), M_CONCRETE, parent, bevel=0.004)
        cursor = c + w / 2
    seg(cursor, hi, SILL, HEAD)


def build_floor(index):
    root = empty(f"floor_{index}", (0, 0, index * FLOOR_H))
    z0 = index * FLOOR_H  # world base for placement; parenting keeps world pos

    def L(x, y, z):
        return (x, y, z0 + z)

    # Slab + edge beams + tile finish
    box("slab", L(0, 0, -0.11), (W, D, 0.22), M_CONCRETE, root, bevel=0.012)
    box("edgeF", L(0, -5.5, 0.18), (W, 0.18, 0.4), M_CONCRETE, root, bevel=0.01)
    box("edgeB", L(0, 5.5, 0.18), (W, 0.18, 0.4), M_CONCRETE, root, bevel=0.01)
    box("edgeL", L(-8, 0, 0.18), (0.18, D, 0.4), M_CONCRETE, root, bevel=0.01)
    box("edgeR", L(8, 0, 0.18), (0.18, D, 0.4), M_CONCRETE, root, bevel=0.01)
    box("tilefloor", L(0, 0, 0.028), (W - 0.35, D - 0.35, 0.055), M_MARBLE, root, bevel=0.004)

    # Columns
    for cx in (-7.4, -3.7, 0, 3.7, 7.4):
        for cyy in (-4.9, 0, 4.9):
            box("column", L(cx, cyy, 1.6), (0.3, 0.3, 3.2), M_CONCRETE, root, bevel=0.012)
    # Ceiling beams (visible in interiors from below / xray)
    for bx in (-3.7, 0, 3.7):
        box("beam", L(bx, 0, 2.95), (0.28, D - 0.4, 0.5), M_CONCRETE, root, bevel=0.01)

    # Walls (Blender front = -Y)
    front_wins = [-6.1, -3.7, -1.3, 1.3, 3.7, 6.1]
    if index == 0:
        wall_run(root, "x", -5.41, -8, 8, [w for w in front_wins if abs(w) > 1.4], door_gap=True, zbase=z0)
    else:
        wall_run(root, "x", -5.41, -8, 8, front_wins, zbase=z0)
    wall_run(root, "x", 5.41, -8, 8, [-5.5, -2.8, 0, 2.8, 5.5], zbase=z0)
    wall_run(root, "y", 7.91, -5.5, 5.5, [-3.6, -1.2, 1.2, 3.6], zbase=z0)
    wall_run(root, "y", -7.91, -5.5, 5.5, [-3.6, -1.2, 1.2, 3.6], zbase=z0)

    # Sun fins (front upper floors)
    if index >= 1:
        for fx in (-4.9, -2.5, 0, 2.5, 4.9):
            box("fin", L(fx, -5.62, 1.62), (0.1, 0.36, 2.55), M_CONCRETE, root, bevel=0.01)

    # Balconies
    if index >= 1:
        for bx in (-3.7, 3.7):
            box("balcony", L(bx, -6.12, 0.1), (3.3, 1.35, 0.18), M_CONCRETE, root, bevel=0.015)
            box("brail", L(bx, -6.76, 1.08), (3.3, 0.06, 0.06), M_DARKMETAL, root, bevel=0.008)
            box("brail", L(bx - 1.62, -6.12, 1.08), (0.06, 1.3, 0.06), M_DARKMETAL, root, bevel=0.008)
            box("brail", L(bx + 1.62, -6.12, 1.08), (0.06, 1.3, 0.06), M_DARKMETAL, root, bevel=0.008)
            xx = bx - 1.5
            while xx <= bx + 1.51:
                cyl("baluster", L(xx, -6.76, 0.62), 0.018, 0.9, M_DARKMETAL, root, verts=10)
                xx += 0.22
            for sx in (bx - 1.62, bx + 1.62):
                zz = -6.7
                while zz <= -5.55:
                    cyl("baluster", L(sx, zz, 0.62), 0.018, 0.9, M_DARKMETAL, root, verts=10)
                    zz += 0.22
            # Glass balustrade panels inside the metal rail
            box("balglassF", L(bx, -6.74, 0.62), (3.2, 0.02, 0.85), M_GLASS, root, bevel=0)
            for sx in (bx - 1.62, bx + 1.62):
                box("balglassS", L(sx, -6.12, 0.62), (0.02, 1.25, 0.85), M_GLASS, root, bevel=0)

    # External AC units + downpipe
    if index >= 1:
        for ax in (-1.3, 4.9):
            box("acout", L(ax, -5.74, 0.62), (0.92, 0.34, 0.62), M_WHITE_PAINT, root, bevel=0.02)
            cyl("acfan", L(ax, -5.93, 0.62), 0.21, 0.03, M_DARKMETAL, root, rot=(math.radians(90), 0, 0))
        cyl("downpipe", L(7.74, -5.6, 1.6), 0.055, FLOOR_H, M_STEEL, root, verts=12)

    # Core (lift + stairs block) with steel lift doors
    box("core", L(-4.8, 2.2, 1.5), (3.2, 2.8, 3.0), M_GREY, root, bevel=0.02)
    box("liftdoor", L(-5.08, 0.77, 1.15), (0.55, 0.035, 2.3), M_STEEL, root, bevel=0.008)
    box("liftdoor", L(-4.5, 0.77, 1.15), (0.55, 0.035, 2.3), M_STEEL, root, bevel=0.008)
    box("stairdoor", L(-3.55, 0.77, 1.05), (0.9, 0.04, 2.1), M_WOOD, root, bevel=0.01)

    # Partitions + ajar timber door (upper floors)
    if index > 0:
        for (px, py, sx, sy) in [(0.7, 1.9, 3.2, 0.07), (5.1, 1.9, 3.7, 0.07), (-4.6, 0.85, 0.07, 2.1)]:
            box("partition", L(px, py, 1.25), (sx, sy, 2.5), M_PLASTER_INT, root, bevel=0.008)
        dg = box("door", L(2.75, 2.05, 1.05), (0.9, 0.045, 2.1), M_WOOD, root, bevel=0.01, rot=(0, 0, 0.5))
        sphere("knob", L(3.05, 1.72, 1.05), 0.035, M_STEEL, root)

    # Ceiling luminaires
    for lx in (-5.9, -2.4, 1.0, 4.4):
        for ly in (-2.0, 0.2):
            box("luminaire", L(lx, ly, 2.98), (1.1, 0.16, 0.035), M_LAMP, root, bevel=0.005)

    # Workstations (desks, monitors, chairs)
    for (dx, dy) in [(0.2, -1.2), (1.8, -1.2), (3.4, -1.2), (0.2, -3.3), (1.8, -3.3), (3.4, -3.3)]:
        box("desk", L(dx, dy, 0.74), (1.3, 0.66, 0.055), M_WOOD, root, bevel=0.01)
        for sgn in (-1, 1):
            box("deskleg", L(dx + sgn * 0.55, dy, 0.37), (0.04, 0.5, 0.72), M_DARKMETAL, root, bevel=0.005)
        box("monitor", L(dx, dy + 0.05, 1.1), (0.56, 0.035, 0.34), M_BLACK_PLASTIC, root, bevel=0.008)
        box("screen", L(dx, dy + 0.028, 1.1), (0.5, 0.006, 0.28), M_SCREEN, root, bevel=0)
        box("chair", L(dx, dy - 0.62, 0.46), (0.44, 0.42, 0.06), M_FABRIC2, root, bevel=0.015)
        box("chairback", L(dx, dy - 0.82, 0.78), (0.44, 0.05, 0.6), M_FABRIC2, root, bevel=0.015)

    # Lounge sofa + coffee table (every floor, front-left is open plan)
    box("rug", L(-5.1, -3.0, 0.066), (3.4, 2.3, 0.02), flat_mat("Rug", (0.45, 0.4, 0.32), roughness=1.0), root, bevel=0.005)
    box("sofa", L(-5.2, -3.2, 0.36), (2.3, 0.95, 0.48), M_FABRIC, root, bevel=0.09)
    box("sofaback", L(-5.2, -2.82, 0.78), (2.3, 0.24, 0.62), M_FABRIC, root, bevel=0.09)
    for sgn in (-1, 1):
        box("sofaarm", L(-5.2 + sgn * 1.04, -3.2, 0.72), (0.24, 0.95, 0.34), M_FABRIC, root, bevel=0.08)
    box("coffeetable", L(-5.15, -2.0, 0.44), (1.25, 0.62, 0.05), M_WOOD, root, bevel=0.015)

    # Smoke detectors + sprinklers hints on ceiling
    for sx in (-5.9, -2.4, 1.0, 4.4):
        cyl("smoke", L(sx, -1.0, 3.12), 0.09, 0.05, M_WHITE_PAINT, root, verts=16)
    cyl("sprinklerpipe", L(0, -1.0, 3.16), 0.03, 13.0, M_RED, root, rot=(0, math.radians(90), 0), verts=10)

    # Floor distribution board (wall-mounted, breakers visible)
    db = box("db", L(-3.05, 1.3, 1.5), (0.22, 1.05, 1.35), M_STEEL, root, bevel=0.015)
    box("dbdoor", L(-3.18, 1.62, 1.5), (0.03, 0.9, 1.25), M_WHITE_PAINT, root, bevel=0.008, rot=(0, 0, 0))
    for r_i, ry in enumerate((1.15, 1.48, 1.81)):
        for c_i in range(6):
            box("mcb", L(-3.2, 0.95 + c_i * 0.16, ry), (0.05, 0.11, 0.18), M_BLACK_PLASTIC, root, bevel=0.005)
    box("busbar", L(-3.2, 1.3, 1.98), (0.04, 0.95, 0.04), M_COPPER, root, bevel=0.004)

    return root


for i in range(FLOORS):
    build_floor(i)

# Ground floor reception + feature slat wall + entrance doors
g0 = bpy.data.objects["floor_0"]
z0 = 0.0
box("reception", (1.2, -2.6, 0.55), (2.6, 0.7, 0.9), M_WOOD, g0, bevel=0.02)
box("receptiontop", (1.2, -2.6, 1.03), (2.8, 0.84, 0.07), M_MARBLE, g0, bevel=0.01)
box("featurewall", (1.2, -0.5, 1.5), (3.4, 0.1, 2.9), M_PLASTER_INT, g0, bevel=0.01)
for i in range(9):
    box("slat", (-0.35 + i * 0.39, -0.575, 1.5), (0.09, 0.04, 2.7), M_WOOD, g0, bevel=0.006)
for sgn in (-1, 1):
    box("entrancedoor", (sgn * 0.64, -5.44, 1.22), (1.18, 0.05, 2.44), M_GLASS, g0, bevel=0)
    cyl("doorhandle", (sgn * 0.14, -5.52, 1.15), 0.025, 0.85, M_STEEL, g0, verts=10)
box("signband", (0, -5.56, 2.84), (5.5, 0.12, 0.78), M_DARKMETAL, g0, bevel=0.01)
# Ground-floor shopfront (front-left): full-height glazing, mullions, sign, door
for i, sx in enumerate([-5.6, -4.65, -3.7, -2.75]):
    box("shopglass", (sx, -5.56, 1.32), (0.88, 0.04, 2.5), M_GLASS, g0, bevel=0)
for sx in (-6.05, -5.13, -4.18, -3.23, -2.28):
    box("shopmullion", (sx, -5.57, 1.32), (0.07, 0.06, 2.55), M_ALU, g0, bevel=0.005)
box("shophead", (-4.14, -5.56, 2.62), (4.1, 0.08, 0.14), M_ALU, g0, bevel=0.005)
box("shopsill", (-4.14, -5.56, 0.08), (4.1, 0.1, 0.16), M_ALU, g0, bevel=0.005)
box("shopsign", (-4.14, -5.58, 2.95), (4.3, 0.1, 0.52), M_DARKMETAL, g0, bevel=0.01)
box("shopdoor", (-1.85, -5.5, 1.25), (0.95, 0.05, 2.4), M_GLASS, g0, bevel=0)
cyl("shophandle", (-1.5, -5.58, 1.1), 0.022, 0.7, M_STEEL, g0, verts=10)
try:
    bpy.ops.object.text_add(location=(-4.14, -5.66, 2.95), rotation=(math.radians(90), 0, 0))
    _txt = bpy.context.active_object
    _txt.name = "shopsigntext"
    _txt.data.body = "BRIGHTLIFE"
    _txt.data.align_x = "CENTER"
    _txt.data.align_y = "CENTER"
    _txt.data.size = 0.34
    _txt.data.extrude = 0.008
    _txt.data.materials.append(M_WHITE_PAINT)
    parent_to(_txt, g0)
except Exception as exc:  # noqa: BLE001
    print(f"SHOP_SIGN_TEXT_SKIPPED {exc}")
# Electrical main room (ground, rear-left): cabinets, inverter, batteries
for i, ex in enumerate((-6.4, -5.5, -4.6)):
    box("mainpanel", (ex, 4.1, 1.05), (0.82, 0.62, 2.1), M_STEEL, g0, bevel=0.015)
    box("panelwindow", (ex, 3.78, 1.55), (0.6, 0.02, 0.28), M_SCREEN, g0, bevel=0.004)
    box("copperstrip", (ex, 3.78, 0.8), (0.04, 0.02, 0.9), M_COPPER, g0, bevel=0.002)
box("inverter", (-2.2, 4.5, 0.75), (1.4, 0.8, 1.5), M_WHITE_PAINT, g0, bevel=0.02)
for i in range(3):
    box("battery", (-2.7 + i * 0.5, 3.6, 0.3), (0.42, 0.55, 0.6), M_BLACK_PLASTIC, g0, bevel=0.015)
    cyl("battterm", (-2.7 + i * 0.5, 3.6, 0.64), 0.03, 0.08, M_RED, g0, verts=8)
# Network rack (ground rear-right)
M_LED = flat_mat("PortLED", (0.05, 0.3, 0.1), emission=(0.2, 0.9, 0.3), emission_strength=1.4)
for i in range(2):
    rx = 5.2 + i * 1.3
    box("rack", (rx, 4.3, 1.05), (1.1, 0.8, 2.1), M_DARKMETAL, g0, bevel=0.012)
    for u in range(7):
        box("patch", (rx, 3.88, 0.45 + u * 0.24), (0.95, 0.03, 0.13), M_BLACK_PLASTIC, g0, bevel=0.004)
        for d in range(4):
            box("portled", (rx - 0.33 + d * 0.22, 3.86, 0.45 + u * 0.24), (0.05, 0.012, 0.05), M_LED, g0, bevel=0)
# Security desk + monitors (ground)
box("secd desk", (4.2, -3.4, 0.55), (2.2, 0.8, 0.9), M_DARKMETAL, g0, bevel=0.015)
for i in range(3):
    box("secmon", (3.6 + i * 0.6, -3.55, 1.35), (0.52, 0.04, 0.34), M_BLACK_PLASTIC, g0, bevel=0.006)
    box("secscreen", (3.6 + i * 0.6, -3.58, 1.35), (0.46, 0.008, 0.28), M_SCREEN, g0, bevel=0)
# CCTV cameras: dome + bullet at entrance/corridors (ground + floor 1)
for root_name, base_z in (("floor_0", 0.0), ("floor_1", FLOOR_H)):
    root = bpy.data.objects[root_name]
    for (cx, cy) in ((-6.5, -4.6), (6.8, -1.0), (2.0, 4.6)):
        cyl("domebase", (cx, cy, base_z + 3.05), 0.11, 0.08, M_WHITE_PAINT, root, verts=16)
        sphere("dome", (cx, cy, base_z + 2.98), 0.1, M_BLACK_PLASTIC, root, scale=(1, 1, 0.65))
    box("bullet", (7.6, -4.2, base_z + 2.6), (0.34, 0.16, 0.16), M_WHITE_PAINT, root, bevel=0.03,
        rot=(0, 0, math.radians(-25)))
    cyl("bulletlens", (7.42, -4.32, base_z + 2.56), 0.045, 0.05, M_GLASS, root,
        rot=(math.radians(90), 0, math.radians(-25)), verts=12)
# Fire alarm panel + MCP at ground lobby
box("firepanel", (-1.6, -4.9, 1.5), (0.7, 0.18, 1.1), M_RED, g0, bevel=0.015)
box("mcp", (-1.6, -4.78, 1.3), (0.22, 0.04, 0.3), M_RED, g0, bevel=0.01)

# Conference table + chairs (floor 2), bed (floor 1), kitchen (floor 3)
f2 = bpy.data.objects["floor_2"]
box("conftable", (5.3, 3.5, 0.74), (3.1, 1.45, 0.09), M_WOOD, f2, bevel=0.02)
for i in range(6):
    cx = 4.3 + (i % 3) * 1.0
    cy = 3.5 + (1 if i < 3 else -1) * 1.18
    box("confchair", (cx, cy, 0.46), (0.52, 0.48, 0.06), M_BLACK_PLASTIC, f2, bevel=0.015)
    box("confchairb", (cx, cy + (0.22 if i < 3 else -0.22), 0.78), (0.52, 0.05, 0.6), M_BLACK_PLASTIC, f2, bevel=0.015)
f1 = bpy.data.objects["floor_1"]
box("bedframe", (5.7, -3.3, 0.28), (1.6, 2.25, 0.32), M_WOOD, f1, bevel=0.02)
box("mattress", (5.7, -3.3, 0.54), (1.5, 2.12, 0.24), M_WHITE_PAINT, f1, bevel=0.08)
box("blanket", (5.7, -2.98, 0.66), (1.52, 1.35, 0.08), M_FABRIC, f1, bevel=0.03)
for sgn in (-1, 1):
    box("pillow", (5.7 + sgn * 0.4, -4.1, 0.72), (0.58, 0.38, 0.15), M_WHITE_PAINT, f1, bevel=0.07)
f3 = bpy.data.objects["floor_3"]
box("kitchencounter", (-6.1, 4.55, 0.46), (3.4, 0.66, 0.92), M_GREY, f3, bevel=0.015)
box("kitchentop", (-6.1, 4.58, 0.95), (3.5, 0.72, 0.05), M_DARKMETAL, f3, bevel=0.008)
box("kitchenupper", (-6.1, 4.9, 2.05), (3.4, 0.36, 0.75), M_WOOD, f3, bevel=0.012)
box("fridge", (-3.85, 4.55, 0.95), (0.85, 0.7, 1.9), M_STEEL, f3, bevel=0.02)

# -------------------------------------------------------------------------- #
# Roof + basement
# -------------------------------------------------------------------------- #
roof = empty("roof", (0, 0, FLOORS * FLOOR_H))
rz = FLOORS * FLOOR_H
box("roofslab", (0, 0, rz + 0.1), (W, D, 0.2), M_CONCRETE, roof, bevel=0.012)
for (px, py, sx, sy) in [(0, -5.44, W + 0.2, 0.25), (0, 5.44, W + 0.2, 0.25), (-7.94, 0, 0.25, D + 0.2), (7.94, 0, 0.25, D + 0.2)]:
    box("parapet", (px, py, rz + 0.55), (sx, sy, 0.7), M_PLASTER, roof, bevel=0.015)
    box("coping", (px, py, rz + 0.94), (sx + (0.12 if sy < 1 else 0), sy + (0.12 if sx > 1 else 0), 0.09), M_CONCRETE, roof, bevel=0.01)
# AHU
box("ahu", (-1.0, -0.3, rz + 1.05), (3.4, 1.9, 1.5), M_STEEL, roof, bevel=0.03)
box("ahutop", (-1.0, -0.3, rz + 1.84), (3.5, 2.0, 0.08), M_DARKMETAL, roof, bevel=0.01)
for fx in (-1.95, -1.0, -0.05):
    cyl("ahufan", (fx, -0.3, rz + 1.92), 0.34, 0.1, M_DARKMETAL, roof, verts=24)
cyl("ahu duct", (-1.0, 1.4, rz + 1.2), 0.32, 2.2, M_STEEL, roof, rot=(math.radians(90), 0, 0), verts=16)
# Chiller
box("chiller", (3.6, 1.6, rz + 0.65), (2.4, 1.5, 1.1), M_GREY, roof, bevel=0.03)
for fx in (3.0, 4.2):
    cyl("chillerfan", (fx, 1.6, rz + 1.28), 0.38, 0.1, M_DARKMETAL, roof, verts=24)
# Water tank
cyl("tank", (5.1, -2.7, rz + 1.0), 1.05, 1.7, M_TANK, roof, verts=28)
cyl("tanklid", (5.1, -2.7, rz + 1.9), 1.08, 0.09, M_DARKMETAL, roof, verts=28)
# Lift overrun + door
box("liftoverrun", (-4.9, 2.2, rz + 1.25), (3.0, 2.6, 2.5), M_PLASTER, roof, bevel=0.02)
box("liftroofdoor", (-4.9, 0.88, rz + 1.05), (0.95, 0.05, 2.1), M_WOOD, roof, bevel=0.01)
# Solar array (front-right of roof)
for i in range(4):
    sx = 1.8 + i * 1.75
    box("solar", (sx, -3.7, rz + 0.85), (1.55, 1.9, 0.06), M_SOLAR, roof, bevel=0.008, rot=(math.radians(-18), 0, 0))
    box("solarleg", (sx, -3.3, rz + 0.42), (0.08, 0.08, 0.85), M_STEEL, roof, bevel=0.005)
# Lightning arrester
cyl("lightning", (7.3, 4.6, rz + 1.7), 0.03, 2.8, M_COPPER, roof, verts=10)
sphere("arrestertip", (7.3, 4.6, rz + 3.15), 0.09, M_COPPER, roof)
# Rooftop terrace railing (front + sides, above parapet)
for rx in [x * 1.5 for x in range(-5, 6)]:
    cyl("roofrailpost", (rx, -5.44, rz + 1.22), 0.022, 0.56, M_STEEL, roof, verts=10)
cyl("roofrailT", (0, -5.44, rz + 1.5), 0.03, 15.4, M_STEEL, roof, rot=(0, math.radians(90), 0), verts=10)
cyl("roofrailM", (0, -5.44, rz + 1.24), 0.02, 15.4, M_STEEL, roof, rot=(0, math.radians(90), 0), verts=10)
for sy in (-3.5, -1.0, 1.5, 4.0):
    for sgn in (-1, 1):
        cyl("roofrailpost", (sgn * 7.94, sy, rz + 1.22), 0.022, 0.56, M_STEEL, roof, verts=10)
for sgn in (-1, 1):
    cyl("roofrailT", (sgn * 7.94, 0, rz + 1.5), 0.03, 10.6, M_STEEL, roof, rot=(math.radians(90), 0, 0), verts=10)

# Roof vents
for vx in (-6.5, 6.8):
    cyl("roofvent", (vx, 3.8, rz + 0.7), 0.22, 1.2, M_STEEL, roof, verts=16)
    cyl("roofventcap", (vx, 3.8, rz + 1.36), 0.3, 0.08, M_DARKMETAL, roof, verts=16)

# Basement
box("raft", (0, 0, -0.6), (W + 1, D + 1, 0.35), M_CONCRETE, basement, bevel=0.02)
for fx in (-7.4, -3.7, 0, 3.7, 7.4):
    for fy in (-4.9, 0, 4.9):
        box("footing", (fx, fy, -1.4), (1.3, 1.3, 1.3), M_CONCRETE, basement, bevel=0.02)
cyl("ugtank", (5, 2, -1.5), 1.7, 1.9, M_STEEL, basement, verts=28)
box("pumpbase", (-4.2, 2, -1.3), (1.5, 0.9, 0.7), M_DARKMETAL, basement, bevel=0.015)
cyl("pumpmotor", (-3.75, 2, -0.75), 0.3, 0.9, M_GREY, basement, rot=(0, math.radians(90), 0), verts=20)
box("earthingpit", (-6.6, -3.2, -1.25), (1.1, 1.1, 0.14), M_COPPER, basement, bevel=0.01)
cyl("earthrod", (-6.6, -3.2, -1.9), 0.05, 1.3, M_COPPER, basement, verts=10)
box("ugconduit", (-2, -4.2, -0.9), (9, 0.3, 0.12), M_DARKMETAL, basement, bevel=0.008)
cyl("ugdrain", (2, 4, -0.97), 0.16, 12, M_GREY, basement, rot=(0, math.radians(90), 0), verts=14)

# -------------------------------------------------------------------------- #
# Site: plot, road, compound, neighbours, trees, cars, lights
# -------------------------------------------------------------------------- #
box("plinth", (0, -1.2, -0.2), (25, 21, 0.4), M_CONC_FLOOR, site, bevel=0.02)
box("steps1", (0, -5.95, -0.06), (7.4, 0.9, 0.12), M_CONCRETE, site, bevel=0.01)
box("steps2", (0, -6.75, -0.18), (8.0, 0.9, 0.1), M_CONCRETE, site, bevel=0.01)
box("steps3", (0, -7.55, -0.3), (8.6, 0.9, 0.1), M_CONCRETE, site, bevel=0.01)
box("canopy", (0, -6.35, 3.35), (7.0, 3.1, 0.18), M_CONCRETE, site, bevel=0.02)
for sgn in (-1, 1):
    cyl("canopycol", (sgn * 2.6, -7.55, 1.55), 0.07, 3.1, M_DARKMETAL, site, verts=14)

# Road + footpath (front = -Y)
box("road", (0, -16.2, -0.47), (170, 7.2, 0.07), M_ASPHALT, site, bevel=0)
box("footpath", (0, -12.15, -0.44), (170, 1.9, 0.14), M_CONCRETE, site, bevel=0.01)
box("edgeline", (0, -13.05, -0.42), (170, 0.16, 0.03), M_LINE, site, bevel=0)
for i in range(21):
    box("dash", (-40 + i * 4, -16.2, -0.425), (2.1, 0.15, 0.015), M_LINE, site, bevel=0)

# Compound wall + gate pillars + sliding gate
for (px, py, sx, sy) in [(-12.3, -1.2, 0.25, 20.8), (12.3, -1.2, 0.25, 20.8), (0, 9.2, 24.6, 0.25),
                          (-7.3, -11.55, 10, 0.25), (7.3, -11.55, 10, 0.25)]:
    box("compound", (px, py, 0.85), (sx, sy, 1.7), M_PLASTER, site, bevel=0.015)
    box("coping", (px, py, 1.76), (sx + (0.13 if sy < 1 else 0), sy + (0.13 if sx > 1 else 0), 0.12), M_CONCRETE, site, bevel=0.01)
for sgn in (-1, 1):
    box("gatepillar", (sgn * 2.35, -11.55, 1.0), (0.52, 0.52, 2.0), M_CONCRETE, site, bevel=0.015)
    box("gatecap", (sgn * 2.35, -11.55, 2.06), (0.66, 0.66, 0.12), M_CONCRETE, site, bevel=0.01)
box("gaterailT", (1.15, -11.55, 1.5), (3.7, 0.06, 0.08), M_DARKMETAL, site, bevel=0.005)
box("gaterailB", (1.15, -11.55, 0.18), (3.7, 0.06, 0.08), M_DARKMETAL, site, bevel=0.005)
for i in range(13):
    box("gatebar", (1.15 - 1.8 + i * 0.3, -11.55, 0.84), (0.045, 0.045, 1.36), M_DARKMETAL, site, bevel=0.004)

# Parking + cars
box("parkpad", (10.5, 1, 0.02), (2.9, 12.5, 0.04), M_ASPHALT, site, bevel=0.005)
for pz in (-6.2, -3.4, -0.6, 2.2, 5.0):
    box("bayline", (10.5, pz, 0.045), (2.7, 0.1, 0.012), M_LINE, site, bevel=0)


def car(name, loc, ry, mat):
    g = empty(name, loc)
    g.rotation_euler = (0, 0, ry)
    body = box("carbody", (0, 0, 0.58), (4.25, 1.78, 0.58), mat, None, bevel=0.14)
    parent_to(body, g, keep_world=False)
    cabin = box("carcabin", (-0.25, 0, 1.08), (2.25, 1.62, 0.52), M_GLASS, None, bevel=0.16)
    parent_to(cabin, g, keep_world=False)
    for (wx, wy) in ((-1.45, 0.82), (1.45, 0.82), (-1.45, -0.82), (1.45, -0.82)):
        w = cyl("wheel", (wx, wy, 0.34), 0.34, 0.22, M_TYRE, None, rot=(math.radians(90), 0, 0), verts=20)
        parent_to(w, g, keep_world=False)
    return g


if "--omit-trees-cars" not in argv:
    car("car1", (10.5, 2.0, 0), math.radians(90), M_CAR1)
    car("car2", (10.5, -3.6, 0), math.radians(-90), M_CAR2)

# Neighbours (set back, generated facade texture with window grid)
def facade_image(name, base, cols=16, rows=12):
    import random as _random

    rng = _random.Random(hash(name) & 0xFFFF)
    S = 512
    img = bpy.data.images.new(name, S, S, alpha=False)
    px = [0.0] * (S * S * 4)
    cw, ch = S / cols, S / rows
    for y in range(S):
        row = int(y / ch)
        for x in range(S):
            col = int(x / cw)
            lx, ly = x - col * cw, y - row * ch
            in_win = cw * 0.32 < lx < cw * 0.68 and ch * 0.28 < ly < ch * 0.64
            n = rng.uniform(-0.03, 0.03)
            if in_win:
                r, g, b = 0.1, 0.14, 0.17
                if ly < ch * 0.3:
                    r, g, b = 0.2, 0.27, 0.3
            else:
                r, g, b = base[0] + n, base[1] + n, base[2] + n
                if ly < 3:
                    r, g, b = r * 0.82, g * 0.82, b * 0.82
            i = (y * S + x) * 4
            px[i], px[i + 1], px[i + 2], px[i + 3] = r, g, b, 1.0
    img.pixels = px
    img.pack()
    return img


def facade_mat(name, base):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.9
    itex = nodes.new("ShaderNodeTexImage")
    itex.image = facade_image(name + "Tex", base)
    links.new(itex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def neighbour(name, loc, dims, tint):
    mat = facade_mat(name + "Mat", tint)
    return box(name, loc, dims, mat, site, bevel=0.03)


neighbour("nb1", (-46, 8, 6), (14, 12, 13), (0.85, 0.8, 0.7))
neighbour("nb2", (-48, -18, 5), (12, 11, 10.5), (0.9, 0.85, 0.75))
neighbour("nb3", (56, 20, 7), (15, 13, 15), (0.88, 0.83, 0.72))
neighbour("nb4", (58, -16, 6), (13, 11, 12.5), (0.84, 0.8, 0.72))
neighbour("nb5", (-24, 44, 9), (16, 13, 19), (0.92, 0.88, 0.8))
neighbour("nb6", (24, 45, 7), (14, 12, 15), (0.87, 0.82, 0.74))


def tree(name, loc, s=1.0, seed=1):
    g = empty(name, loc)
    parent_to(cyl("trunk", (0, 0, 0.75 * s), 0.11 * s, 1.5 * s, M_TRUNK, None, verts=12), g, keep_world=False)
    parent_to(cyl("branch", (0.3 * s, 0.05, 1.55 * s), 0.05 * s, 0.9 * s, M_TRUNK, None,
        rot=(0, math.radians(38), 0), verts=10), g, keep_world=False)
    parent_to(cyl("branch", (-0.28 * s, -0.05, 1.5 * s), 0.045 * s, 0.85 * s, M_TRUNK, None,
        rot=(0, math.radians(-40), 0), verts=10), g, keep_world=False)
    blobs = [
        (0, 0, 2.3, 0.85),
        (0.55, 0.25, 2.7, 0.55),
        (-0.55, -0.22, 2.65, 0.52),
        (0.7, -0.15, 2.15, 0.5),
        (-0.7, 0.18, 2.2, 0.48),
        (0.1, 0.42, 2.95, 0.5),
    ]
    tex = bpy.data.textures.new(name + "Disp", type="CLOUDS")
    tex.noise_scale = 2.4
    global M_LEAF_CARD
    try:
        M_LEAF_CARD
    except NameError:
        M_LEAF_CARD = leaf_card_material()
    for i, (bx, by, bz, br) in enumerate(blobs):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=br * s, location=(bx * s, by * s, bz * s))
        o = bpy.context.active_object
        o.name = "canopy"
        o.scale = (1, 1, 0.86)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bpy.ops.object.shade_smooth()
        disp = o.modifiers.new("disp", "DISPLACE")
        disp.texture = tex
        disp.strength = 0.5 * s
        disp.mid_level = 0.5
        o.data.materials.append(M_LEAF)
        parent_to(o, g, keep_world=False)
    # Leaf cards scattered over canopy surfaces for close-up foliage detail.
    import random as _random

    rng = _random.Random(seed * 7919 + 13)
    for _ in range(140):
        bx, by, bz, br = blobs[rng.randrange(len(blobs))]
        u = rng.uniform(-1.0, 1.0)
        th = rng.uniform(0, math.tau)
        r_xy = math.sqrt(max(0.0, 1.0 - u * u))
        rr = br * s * rng.uniform(0.92, 1.12)
        loc = (
            (bx + r_xy * math.cos(th)) * s * 0.9,
            (by + r_xy * math.sin(th)) * s * 0.9,
            bz * s + u * br * s * 0.95,
        )
        bpy.ops.mesh.primitive_plane_add(
            size=rng.uniform(0.5, 0.85),
            location=loc,
            rotation=(rng.uniform(0, math.tau), rng.uniform(0, math.tau), rng.uniform(0, math.tau)),
        )
        card = bpy.context.active_object
        card.name = "leafcard"
        card.data.materials.append(M_LEAF_CARD)
        parent_to(card, g, keep_world=False)
    return g


if "--omit-trees" not in argv and "--omit-trees-cars" not in argv:
    for (tx, ty, ts, seed) in [(-10.5, -4.5, 2.2, 3), (-11.3, 2.6, 1.9, 17), (10.6, -5.6, 2.1, 29),
                                (11.4, 3.5, 2.4, 41), (-9.6, -9.2, 1.7, 53), (9.7, -9.7, 1.8, 67)]:
        tree(f"tree{seed}", (tx, ty, 0), s=ts, seed=seed)

# Street lights
lamp_heads = []
for sx in (-15, 15):
    cyl("lampole", (sx, -12.35, 2.2), 0.06, 5.2, M_DARKMETAL, site, verts=12)
    cyl("lamparm", (sx, -13.2, 4.75), 0.04, 1.8, M_DARKMETAL, site, rot=(math.radians(90), 0, 0), verts=10)
    lh = box("lamphead", (sx, -14.1, 4.72), (0.72, 0.3, 0.12), M_LAMP, site, bevel=0.02)
    lamp_heads.append(lh)
for bx in (-3.4, 3.4):
    cyl("bollard", (bx, -9.6, 0.45), 0.09, 0.9, M_STEEL, site, verts=14)

# Large ground plane far field
M_FAR = pbr_mat("FarField", "concrete_floor_01_diff", None, scale=0.16, tint=(0.5, 0.48, 0.44))
box("farfield", (0, 0, -0.56), (220, 220, 0.1), M_FAR, site, bevel=0)

# -------------------------------------------------------------------------- #
# Collections: STRUCTURE / GLAZING / MEP / SITE (objects linked, parenting kept)
# -------------------------------------------------------------------------- #
def classify_collections():
    cols = {}
    for cname in ("Structure", "Glazing", "Balconies", "MEP", "Site", "Trees"):
        coll = bpy.data.collections.new(cname)
        bpy.context.scene.collection.children.link(coll)
        cols[cname] = coll
    mep_prefix = (
        "db", "mcb", "busbar", "mainpanel", "inverter", "battery", "rack", "patch",
        "portled", "secmon", "dome", "bullet", "firepanel", "mcp", "ahu", "chiller",
        "solar", "tank", "pump", "acout", "acfan", "luminaire", "smoke", "sprinkler",
        "downpipe", "ugconduit", "ugdrain", "panelwindow", "copperstrip", "battterm",
        "roofvent", "secd",
    )

    def top_parent_name(obj):
        p = obj.parent
        while p is not None and p.parent is not None:
            p = p.parent
        return p.name if p else ""

    for obj in list(bpy.data.objects):
        if obj.type != "MESH":
            continue
        mat_names = [m.name for m in obj.data.materials if m]
        top_name = top_parent_name(obj)
        if obj.name.startswith(("balcony", "brail", "baluster", "balglass")):
            target = "Balconies"
        elif "GlassArch" in mat_names or obj.name.startswith("glass") or obj.name.startswith("shopglass"):
            target = "Glazing"
        elif top_name.startswith("tree"):
            target = "Trees"
        elif top_name == "site":
            target = "Site"
        elif any(obj.name.startswith(pfx) for pfx in mep_prefix):
            target = "MEP"
        else:
            target = "Structure"
        try:
            cols[target].objects.link(obj)
        except RuntimeError:
            pass
    print("COLLECTIONS_CLASSIFIED", {k: len(v.objects) for k, v in cols.items()})


TREE_EXPORT = opt("--export-tree", "")
if TREE_EXPORT:
    _keep = bpy.data.objects.get("tree3")
    if _keep:
        _keep.location = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    for _o in bpy.context.scene.objects:
        if _o.type != "MESH":
            continue
        _p, _names = _o, []
        while _p is not None:
            _names.append(_p.name)
            _p = _p.parent
        if "tree3" in _names:
            _o.select_set(True)
    if _keep:
        _keep.select_set(True)
    try:
        bpy.ops.export_scene.gltf(
            filepath=TREE_EXPORT, export_format="GLB", use_selection=True,
            export_apply=True, export_yup=True, export_materials="EXPORT",
        )
    except TypeError:
        bpy.ops.export_scene.gltf(
            filepath=TREE_EXPORT, export_format="GLB", use_selection=True,
            export_apply=True, export_yup=True,
        )
    print(f"EXPORTED_TREE {TREE_EXPORT}")
    sys.exit(0)

classify_collections()

try:
    _dg = bpy.context.evaluated_depsgraph_get()
    _tris = 0
    for _o in bpy.data.objects:
        if _o.type == "MESH":
            _ev = _o.evaluated_get(_dg)
            _ev.data.calc_loop_triangles()
            _tris += len(_ev.data.loop_triangles)
    print(f"SOURCE_TRIANGLES {_tris}")
except Exception as _exc:  # noqa: BLE001
    print(f"SOURCE_TRIANGLES_FAILED {_exc}")

# -------------------------------------------------------------------------- #
# Lighting + camera + render
# -------------------------------------------------------------------------- #
world = bpy.data.worlds["World"] if "World" in bpy.data.worlds else bpy.data.worlds.new("World")
bpy.context.scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
for n in list(wn):
    wn.remove(n)
wout = wn.new("ShaderNodeOutputWorld")
bg = wn.new("ShaderNodeBackground")
bg.inputs["Strength"].default_value = 0.55
sky = wn.new("ShaderNodeTexSky")
sky.sky_type = "NISHITA"
sky.sun_elevation = math.radians(52)
sky.sun_rotation = math.radians(35)
sky.altitude = 100
wl.new(sky.outputs[0], bg.inputs["Color"])
wl.new(bg.outputs[0], wout.inputs["Surface"])
HDRI_PATH = opt("--hdri", "")
if HDRI_PATH and os.path.exists(HDRI_PATH):
    _env = wn.new("ShaderNodeTexEnvironment")
    _env.image = bpy.data.images.load(HDRI_PATH)
    wl.new(_env.outputs["Color"], bg.inputs["Color"])
    print(f"HDRI_ACTIVE {HDRI_PATH}")

sun_data = bpy.data.lights.new("Sun", "SUN")
sun_data.energy = 4.2
sun_data.angle = math.radians(0.6)
sun_data.color = (1.0, 0.95, 0.86)
sun = bpy.data.objects.new("Sun", sun_data)
sun.location = (28, -34, 42)
sun.rotation_euler = (Vector((0, 0, 8)) - Vector((28, -34, 42))).to_track_quat("-Z", "Y").to_euler()
bpy.context.collection.objects.link(sun)

cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 46
cam = bpy.data.objects.new("Cam", cam_data)
cam.location = (-34, -44, 20)
target = Vector((0, 0, 9.0))
cam.rotation_euler = (target - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
bpy.context.collection.objects.link(cam)
bpy.context.scene.camera = cam

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 96
scene.cycles.use_denoising = True
if "--gpu" in argv:
    _prefs = bpy.context.preferences.addons["cycles"].preferences
    for _dtype in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            _prefs.compute_device_type = _dtype
            break
        except Exception:  # noqa: BLE001
            continue
    if hasattr(_prefs, "refresh_devices"):
        _prefs.refresh_devices()
    for _dev in _prefs.devices:
        _dev.use = _dev.type != "CPU"
    scene.cycles.device = "GPU"
    print("CYCLES_GPU_ENABLED", _prefs.compute_device_type)
else:
    scene.cycles.device = "CPU"
scene.render.resolution_x = 1280
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "None"
scene.view_settings.exposure = 0.0


def apply_evening(on):
    sky.sun_elevation = math.radians(7 if on else 52)
    sky.sun_rotation = math.radians(115 if on else 35)
    sky.altitude = 60 if on else 100
    bg.inputs["Strength"].default_value = 0.3 if on else 0.6
    sun_data.energy = 2.4 if on else 2.7
    sun_data.color = (1.0, 0.72, 0.45) if on else (1.0, 0.95, 0.86)
    for lh in lamp_heads:
        m = lh.data.materials[0]
        bsdf = m.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Emission Strength"].default_value = 3.0 if on else 2.2
    m = M_LAMP.node_tree.nodes["Principled BSDF"]
    m.inputs["Emission Strength"].default_value = 5.0 if on else 2.2


def render_to(path):
    if not path:
        return
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED {path}")


if RENDER_DAY and not EVENING_ONLY:
    apply_evening(False)
    render_to(RENDER_DAY)
if RENDER_EVE and not DAY_ONLY:
    apply_evening(True)
    render_to(RENDER_EVE)

INTERIOR_DIR = opt("--render-interiors", "")
if INTERIOR_DIR:
    os.makedirs(INTERIOR_DIR, exist_ok=True)
    apply_evening(False)
    _orig_samples = scene.cycles.samples
    _orig_lens = cam_data.lens
    _orig_loc = cam.location.copy()
    _orig_rot = cam.rotation_euler.copy()

    def _interior(name, loc, target, lens):
        cam_data.lens = lens
        cam.location = loc
        cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.cycles.samples = 64
        scene.view_settings.exposure = 1.15
        scene.render.filepath = os.path.join(INTERIOR_DIR, name)
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {scene.render.filepath}")

    _interior("interior_office.png", (0.5, -3.6, 2 * FLOOR_H + 1.65), (2.4, -0.4, 2 * FLOOR_H + 0.9), 22)
    _interior("interior_electrical.png", (-7.3, 1.2, 1.65), (-5.6, 4.15, 1.05), 20)
    _interior("interior_lobby.png", (-3.4, -4.4, 1.6), (1.6, 0.4, 1.1), 24)
    scene.view_settings.exposure = 0.0
    scene.cycles.samples = _orig_samples
    cam_data.lens = _orig_lens
    cam.location = _orig_loc
    cam.rotation_euler = _orig_rot

TEST_DIR = opt("--render-test-views", "")
if TEST_DIR:
    import time as _time

    os.makedirs(TEST_DIR, exist_ok=True)
    apply_evening(False)
    _sv = (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        cam.location.copy(),
        cam.rotation_euler.copy(),
    )
    scene.cycles.samples = 64
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720

    def _view(name, loc, target, lens):
        cam_data.lens = lens
        cam.location = loc
        cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(TEST_DIR, name)
        _t0 = _time.time()
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {scene.render.filepath} TIME_S {_time.time() - _t0:.1f}")

    _view("test_lowangle.png", (-13, -17, 2.2), (0, 0, 9.5), 32)
    _view("test_threequarter.png", (-34, -44, 20), (0, 0, 9.0), 46)
    _view("test_elevated.png", (-38, -38, 34), (0, 0, 7.0), 40)
    (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
    ) = _sv[0], _sv[1], _sv[2], _sv[3]
    cam.location = _sv[4]
    cam.rotation_euler = _sv[5]

FINALS_DIR = opt("--render-finals", "")
if FINALS_DIR:
    import time as _time2

    os.makedirs(FINALS_DIR, exist_ok=True)
    apply_evening(False)
    _sv = (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        cam.location.copy(),
        cam.rotation_euler.copy(),
        scene.render.image_settings.file_format,
        scene.render.image_settings.color_depth,
    )
    scene.cycles.samples = 384
    scene.render.resolution_x = 3840
    scene.render.resolution_y = 2160
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_depth = "16"

    def _final(name, blend_name, loc, target, lens):
        cam_data.lens = lens
        cam.location = loc
        cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(FINALS_DIR, name)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(FINALS_DIR, blend_name))
        _t0 = _time2.time()
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {scene.render.filepath} TIME_S {_time2.time() - _t0:.1f}")

    _final("01_lowangle_hero.png", "final_01.blend", (-15, -19, 2.4), (0, 0, 10.0), 30)
    _final("02_threequarter_street.png", "final_02.blend", (-34, -44, 20), (0, 0, 9.0), 46)
    _final("03_balcony_closeup.png", "final_03.blend", (-7.5, -10.5, 2 * FLOOR_H + 1.9), (2.8, -5.4, 2 * FLOOR_H + 1.5), 50)

    # 04 exploded cutaway with colour-coded systems
    _empties = {}
    for _i in range(FLOORS):
        _e = bpy.data.objects.get(f"floor_{_i}")
        if _e:
            _empties[_e.name] = _e.location.copy()
            _e.location.z += _i * 2.45
    _roof_e = bpy.data.objects.get("roof")
    if _roof_e:
        _empties[_roof_e.name] = _roof_e.location.copy()
        _roof_e.location.z += FLOORS * 2.45
    _code_mats = {
        "electrical": flat_mat("CodeElectrical", (0.55, 0.25, 0.02), emission=(1.0, 0.45, 0.08), emission_strength=1.1),
        "fire": flat_mat("CodeFire", (0.5, 0.05, 0.03), emission=(1.0, 0.15, 0.1), emission_strength=1.1),
        "hvac": flat_mat("CodeHVAC", (0.02, 0.3, 0.4), emission=(0.1, 0.65, 0.9), emission_strength=1.1),
        "plumbing": flat_mat("CodePlumbing", (0.03, 0.15, 0.5), emission=(0.15, 0.4, 1.0), emission_strength=1.1),
    }
    _code_prefixes = [
        (("db", "mcb", "busbar", "mainpanel", "inverter", "battery", "copperstrip", "battterm"), "electrical"),
        (("firepanel", "mcp", "smoke", "sprinkler"), "fire"),
        (("ahu", "chiller", "acout", "acfan"), "hvac"),
        (("tank", "pump", "downpipe", "ugdrain", "ugconduit", "ugtank"), "plumbing"),
    ]
    _orig_mats = {}
    for _o in bpy.data.objects:
        if _o.type != "MESH":
            continue
        for _pfxs, _sys in _code_prefixes:
            if any(_o.name.startswith(p) for p in _pfxs):
                _orig_mats[_o.name] = list(_o.data.materials)
                _o.data.materials.clear()
                _o.data.materials.append(_code_mats[_sys])
                break
    _final("04_exploded_cutaway.png", "final_04.blend", (-40, -50, 27), (0, 0, 13.0), 42)
    for _o in bpy.data.objects:
        if _o.name in _orig_mats and _o.type == "MESH":
            _o.data.materials.clear()
            for _m in _orig_mats[_o.name]:
                _o.data.materials.append(_m)
    for _nm, _loc in _empties.items():
        bpy.data.objects[_nm].location = _loc

    # 05 dusk version of 02
    apply_evening(True)
    _final("05_dusk_threequarter.png", "final_05.blend", (-34, -44, 20), (0, 0, 9.0), 46)
    apply_evening(False)

    (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        scene.render.image_settings.file_format,
        scene.render.image_settings.color_depth,
    ) = _sv[0], _sv[1], _sv[2], _sv[3], _sv[6], _sv[7]
    cam.location = _sv[4]
    cam.rotation_euler = _sv[5]

HERO_DIR = opt("--render-hero", "")
if HERO_DIR:
    import time as _time3

    os.makedirs(HERO_DIR, exist_ok=True)
    apply_evening(False)
    _sv = (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        cam.location.copy(),
        cam.rotation_euler.copy(),
        scene.render.image_settings.file_format,
        scene.render.image_settings.color_depth,
        scene.render.image_settings.quality,
    )
    scene.cycles.samples = 128
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.quality = 55
    _a_loc, _b_loc = Vector((-13, -19, 4.2)), Vector((-32, -42, 19))
    _a_tgt, _b_tgt = Vector((0, 0, 9.5)), Vector((0, 0, 8.8))
    _t0 = _time3.time()
    for _f in range(1, 121):
        _t = (_f - 1) / 119
        _e = _t * _t * (3 - 2 * _t)
        cam.location = _a_loc.lerp(_b_loc, _e)
        _tgt = _a_tgt.lerp(_b_tgt, _e)
        cam.rotation_euler = (_tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam_data.lens = 34 + (42 - 34) * _e
        scene.render.filepath = os.path.join(HERO_DIR, f"frame-{_f:04d}")
        bpy.ops.render.render(write_still=True)
        if _f == 1 or _f % 30 == 0:
            print(f"HERO_FRAME {_f} elapsed {_time3.time() - _t0:.0f}s POSE {_e:.2f}")
    print(f"HERO_DONE total_s {_time3.time() - _t0:.0f}")
    (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        scene.render.image_settings.file_format,
        scene.render.image_settings.color_depth,
        scene.render.image_settings.quality,
    ) = _sv[0], _sv[1], _sv[2], _sv[3], _sv[6], _sv[7], _sv[8]
    cam.location = _sv[4]
    cam.rotation_euler = _sv[5]

SYSTEMS_DIR = opt("--render-systems", "")
if SYSTEMS_DIR:
    import time as _time4

    os.makedirs(SYSTEMS_DIR, exist_ok=True)
    apply_evening(False)
    _sv = (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        cam.location.copy(),
        cam.rotation_euler.copy(),
        scene.render.image_settings.file_format,
        scene.render.image_settings.color_depth,
        scene.render.image_settings.quality,
    )
    scene.cycles.samples = 96
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1000
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.quality = 82

    _sys_defs = [
        (
            "system_electrical",
            (("db", "mcb", "busbar", "mainpanel", "inverter", "battery", "copperstrip", "battterm", "panelwindow"), (1.0, 0.45, 0.08)),
            (-7.3, 1.2, 1.65),
            (-5.6, 4.15, 1.05),
            20,
        ),
        (
            "system_security",
            (("dome", "bullet", "secmon", "secscreen", "secd"), (0.15, 0.9, 0.35)),
            (0.8, -4.6, 1.7),
            (4.2, -3.4, 1.2),
            26,
        ),
        (
            "system_network",
            (("rack", "patch", "portled"), (0.2, 0.5, 1.0)),
            (4.0, 1.6, 1.6),
            (5.8, 4.3, 1.1),
            24,
        ),
        (
            "system_fire",
            (("firepanel", "mcp", "smoke", "sprinkler"), (1.0, 0.15, 0.1)),
            (-0.4, -2.6, 1.6),
            (-1.6, -4.9, 1.4),
            28,
        ),
        (
            "system_automation",
            (("luminaire", "screen"), (0.65, 0.35, 1.0)),
            (1.8, -4.6, FLOOR_H + 1.6),
            (5.7, -3.2, FLOOR_H + 1.0),
            26,
        ),
        (
            "system_mep",
            (("ahu", "chiller", "tank", "pump", "acout", "acfan", "downpipe", "ugdrain", "ugconduit", "ugtank", "roofvent"), (0.1, 0.65, 0.9)),
            (-9, -9, FLOORS * FLOOR_H + 3.2),
            (1.5, 0, FLOORS * FLOOR_H + 0.9),
            32,
        ),
    ]
    for _name, (_pfxs, _col), _loc, _tgt, _lens in _sys_defs:
        _hl = flat_mat(f"Highlight{_name}", _col, emission=_col, emission_strength=1.2)
        _orig = {}
        for _o in bpy.data.objects:
            if _o.type == "MESH" and any(_o.name.startswith(p) for p in _pfxs):
                _orig[_o.name] = list(_o.data.materials)
                _o.data.materials.clear()
                _o.data.materials.append(_hl)
        cam_data.lens = _lens
        cam.location = _loc
        cam.rotation_euler = (Vector(_tgt) - Vector(_loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(SYSTEMS_DIR, _name)
        _t0 = _time4.time()
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {scene.render.filepath} TIME_S {_time4.time() - _t0:.1f}")
        for _o in bpy.data.objects:
            if _o.name in _orig and _o.type == "MESH":
                _o.data.materials.clear()
                for _m in _orig[_o.name]:
                    _o.data.materials.append(_m)
    (
        scene.cycles.samples,
        scene.render.resolution_x,
        scene.render.resolution_y,
        cam_data.lens,
        scene.render.image_settings.file_format,
        scene.render.image_settings.color_depth,
        scene.render.image_settings.quality,
    ) = _sv[0], _sv[1], _sv[2], _sv[3], _sv[6], _sv[7], _sv[8]
    cam.location = _sv[4]
    cam.rotation_euler = _sv[5]

blend_path = opt("--blend", "")
if blend_path:
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

if GLB_PATH:
    apply_evening(False)
    # Apply modifiers (bevel / weighted normal / displacement), then join
    # meshes by (floor-group, material) to keep three.js draw calls sane.
    bpy.ops.object.select_all(action="DESELECT")
    for o in scene.objects:
        if o.type == "MESH":
            o.select_set(True)
    mesh_objs = [o for o in scene.objects if o.type == "MESH"]
    for o in mesh_objs:
        if not o.modifiers:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception as exc:  # noqa: BLE001
                print(f"MODIFIER_APPLY_SKIPPED {o.name} {m.name} {exc}")

    def top_group(obj):
        p = obj.parent
        while p is not None and p.parent is not None:
            p = p.parent
        return p.name if p else ""

    from collections import defaultdict

    groups = defaultdict(list)
    for o in list(scene.objects):
        if o.type != "MESH":
            continue
        mat_name = o.data.materials[0].name if o.data.materials else ""
        groups[(top_group(o), mat_name)].append(o)
    for key, members in groups.items():
        if len(members) < 2:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in members:
            o.select_set(True)
        bpy.context.view_layer.objects.active = members[0]
        try:
            bpy.ops.object.join()
        except Exception as exc:  # noqa: BLE001
            print(f"JOIN_SKIPPED {key} {exc}")

    # Textures stay at authored 1k here; size is reduced downstream with
    # gltf-transform (WebP + Draco), which keeps this export faithful.
    bpy.ops.object.select_all(action="DESELECT")
    for o in scene.objects:
        if o.type not in ("CAMERA", "LIGHT"):
            o.select_set(True)
    exported = False
    for kwargs in (
        dict(export_image_format="JPEG", export_image_quality=72),
        dict(export_image_format="JPEG"),
        dict(),
    ):
        try:
            bpy.ops.export_scene.gltf(
                filepath=GLB_PATH,
                export_format="GLB",
                use_selection=True,
                export_apply=False,
                export_yup=True,
                export_materials="EXPORT",
                **kwargs,
            )
            exported = True
            break
        except TypeError:
            continue
    if not exported:
        bpy.ops.export_scene.gltf(
            filepath=GLB_PATH,
            export_format="GLB",
            use_selection=True,
            export_apply=False,
            export_yup=True,
            export_materials="EXPORT",
        )
    print(f"EXPORTED {GLB_PATH}")

print("BUILD_DONE")
