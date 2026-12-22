"""Cycles reference renders for the Brightlife building.

Opens the production blend, configures OptiX/CUDA GPU path tracing with
denoising, sets up the hero + system cameras from the web camera spec and
renders a documented set of reference stills.

Usage (headless):
    blender -b --factory-startup --python blender/scripts/render_reference.py -- \
        --blend=blender/source.blend --out=renders/blender-pass --samples=96

Options:
    --smoke          tiny low-res GPU sanity render (fast)
    --shots=a,b,c    subset of: hero, systems, material, aerial, evening
    --samples=N      override samples
    --res-x=N --res-y=N
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector

SCRIPTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS_DIR))

import camera  # noqa: E402
import lighting  # noqa: E402
from config import ASSETS_HDRI, PROJECT_ROOT, RENDERS_DIR  # noqa: E402


def parse_args() -> dict:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opts: dict = {
        "blend": PROJECT_ROOT / "blender" / "source.blend",
        "out": RENDERS_DIR / "blender-pass",
        "samples": 96,
        "res_x": 1920,
        "res_y": 1080,
        "smoke": False,
        "shots": ["hero", "systems", "material", "aerial", "evening"],
    }
    for arg in argv:
        key, _, value = arg.partition("=")
        if key == "--blend":
            opts["blend"] = Path(value)
        elif key == "--out":
            opts["out"] = Path(value)
        elif key == "--samples":
            opts["samples"] = int(value)
        elif key == "--res-x":
            opts["res_x"] = int(value)
        elif key == "--res-y":
            opts["res_y"] = int(value)
        elif key == "--smoke":
            opts["smoke"] = True
        elif key == "--shots":
            opts["shots"] = [s.strip() for s in value.split(",") if s.strip()]
    for path_key in ("blend", "out"):
        if not Path(opts[path_key]).is_absolute():
            opts[path_key] = PROJECT_ROOT / opts[path_key]
    return opts


def configure_gpu(scene: bpy.types.Scene) -> dict:
    """Enable the fastest available GPU backend and report what was selected."""
    report = {"backend": None, "devices": [], "device": "CPU"}
    scene.render.engine = "CYCLES"
    addon = bpy.context.preferences.addons.get("cycles")
    if addon is None:
        return report
    prefs = addon.preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.refresh_devices()
        except Exception:  # noqa: BLE001 - backend not available in this build
            continue
        devices = list(getattr(prefs, "devices", []))
        gpu_devices = [d for d in devices if d.type in {"OPTIX", "CUDA"}]
        if gpu_devices:
            for device in devices:
                device.use = device.type != "CPU"
            scene.cycles.device = "GPU"
            report.update(
                backend=backend,
                devices=[f"{d.name} ({d.type})" for d in gpu_devices],
                device="GPU",
            )
            break
    return report


def configure_cycles(scene: bpy.types.Scene, samples: int, res_x: int, res_y: int) -> None:
    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.samples = samples
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = 0.02
    cycles.use_denoising = True
    cycles.denoiser = "OPENIMAGEDENOISE"
    cycles.max_bounces = 8
    cycles.diffuse_bounces = 3
    cycles.glossy_bounces = 4
    cycles.transmission_bounces = 6
    cycles.transparent_max_bounces = 8
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    # Color management: AgX keeps architectural highlights natural.
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:  # noqa: BLE001 - look names vary by build
        pass
    scene.view_settings.exposure = 0.0


def apply_hdri() -> str | None:
    hdri = next(iter(ASSETS_HDRI.glob("*.hdr")), None)
    if hdri is None:
        return None
    world = bpy.context.scene.world
    if world is None:
        world = bpy.data.worlds.new("World")
        bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    env = nt.nodes.get("BrightlifeEnv")
    if env is None:
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.name = "BrightlifeEnv"
        env.image = bpy.data.images.load(str(hdri), check_existing=True)
    if bg is not None:
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 1.0
    return str(hdri)


def make_camera(name: str, location: tuple[float, float, float], target: tuple[float, float, float], lens: float = 35) -> bpy.types.Object:
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens
    obj = bpy.data.objects.new(name, cam_data)
    obj.location = location
    direction = Vector(target) - Vector(location)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _hide_trees(hide: bool) -> None:
    """Hide vegetation for system inspection renders (camera rays pass through canopies)."""
    trees = bpy.data.collections.get("Trees")
    if trees is not None:
        trees.hide_render = hide
    for obj in bpy.data.objects:
        low = obj.name.lower()
        if low.startswith(("canopy", "leafcard", "trunk", "branch")):
            obj.hide_render = hide


def render_to(scene: bpy.types.Scene, cam: bpy.types.Object, output: Path) -> dict:
    scene.camera = cam
    output.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output)
    start = time.time()
    bpy.ops.render.render(write_still=True)
    return {"file": str(output), "seconds": round(time.time() - start, 1)}


def main() -> None:
    opts = parse_args()
    bpy.ops.wm.open_mainfile(filepath=str(opts["blend"]))
    scene = bpy.context.scene

    gpu = configure_gpu(scene)
    configure_cycles(scene, opts["samples"], opts["res_x"], opts["res_y"])
    hdri = apply_hdri()
    lighting.setup_day()
    camera.setup_hero_camera()
    for system_id in ("electrical", "security", "network", "fire", "automation", "mep"):
        camera.setup_system_camera(system_id)

    out_dir: Path = opts["out"]
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest: dict = {
        "blend": str(opts["blend"]),
        "hdri": hdri,
        "gpu": gpu,
        "samples": opts["samples"],
        "resolution": [opts["res_x"], opts["res_y"]],
        "blender": bpy.app.version_string,
        "renders": {},
    }

    if opts["smoke"]:
        scene.render.resolution_x = 320
        scene.render.resolution_y = 200
        scene.cycles.samples = 8
        manifest["renders"]["smoke"] = render_to(scene, bpy.data.objects["HeroCamera"], out_dir / "smoke.png")
    else:
        shots = set(opts["shots"])
        if "hero" in shots:
            manifest["renders"]["hero"] = render_to(scene, bpy.data.objects["HeroCamera"], out_dir / "hero.png")
        if "aerial" in shots:
            aerial = make_camera("AerialCamera", (24, -34, 30), (0, 0, 8), lens=30)
            manifest["renders"]["aerial"] = render_to(scene, aerial, out_dir / "aerial.png")
        if "material" in shots:
            # Facade close-up: front facade is at -Y in Blender coordinates.
            mat_cam = make_camera("MaterialCamera", (5.5, -8.5, 5.2), (2.5, -5.5, 4.2), lens=50)
            manifest["renders"]["material"] = render_to(scene, mat_cam, out_dir / "material-facade.png")
        if "systems" in shots:
            _hide_trees(True)
            try:
                for system_id in ("electrical", "security", "network", "fire", "automation", "mep"):
                    cam = bpy.data.objects.get(f"{system_id}Camera")
                    if cam is not None:
                        manifest["renders"][f"system-{system_id}"] = render_to(scene, cam, out_dir / f"system-{system_id}.png")
            finally:
                _hide_trees(False)
        if "evening" in shots:
            lighting.setup_evening()
            # Dim the daylight HDRI so the warm evening lights actually read.
            world = bpy.context.scene.world
            if world is not None and world.use_nodes:
                bg = world.node_tree.nodes.get("Background")
                if bg is not None:
                    bg.inputs["Strength"].default_value = 0.32
                    bg.inputs["Color"].default_value = (1.0, 0.82, 0.68, 1.0)
            scene.view_settings.exposure = 0.6
            manifest["renders"]["evening"] = render_to(scene, bpy.data.objects["HeroCamera"], out_dir / "hero-evening.png")

    manifest_path = out_dir / "render-manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("RENDER-MANIFEST", json.dumps(manifest))


if __name__ == "__main__":
    main()
