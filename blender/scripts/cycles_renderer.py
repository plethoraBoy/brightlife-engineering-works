"""Cycles offline renderer.

Renders high-quality stills of the assembled scene for the website hero
and documentation. Configurable resolution, samples, denoising and color
management for photoreal architectural CGI.
"""

from __future__ import annotations

from pathlib import Path

import bpy

from config import (
    ASSETS_HDRI,
    RENDER_COLOR_MODE,
    RENDER_FORMAT,
    RENDER_RESOLUTION_X,
    RENDER_RESOLUTION_Y,
    RENDER_SAMPLES,
    RENDERS_DIR,
)

__all__ = ["configure_cycles", "render_still", "render_day_evening"]


def configure_cycles(samples: int = RENDER_SAMPLES, denoise: bool = True) -> None:
    """Configure the scene for Cycles production rendering."""
    bpy.context.scene.render.engine = "CYCLES"
    cycles = bpy.context.scene.cycles
    cycles.samples = samples
    cycles.use_denoising = denoise
    cycles.denoiser = "OPENIMAGEDENOISE" if hasattr(cycles, "denoiser") else "OPENIMAGEDENOISE"
    # Use GPU if available: select a backend, refresh devices, enable non-CPU
    # devices and switch the scene to GPU. Falls back to CPU silently.
    addon = bpy.context.preferences.addons.get("cycles")
    if addon is not None:
        prefs = addon.preferences
        for backend in ("OPTIX", "CUDA", "HIP", "METAL"):
            try:
                prefs.compute_device_type = backend
                break
            except Exception:  # noqa: BLE001 - backend unavailable on this build/OS
                continue
        if hasattr(prefs, "refresh_devices"):
            prefs.refresh_devices()
        enabled_gpu = False
        for device in getattr(prefs, "devices", []):
            if device.type != "CPU":
                device.use = True
                enabled_gpu = True
        if enabled_gpu:
            cycles.device = "GPU"


def _apply_hdri(path: Path | None) -> None:
    if path is None or not path.exists():
        return
    world = bpy.context.scene.world
    if world is None:
        world = bpy.data.worlds.new("World")
        bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(path))
    bg = nt.nodes.get("Background")
    if bg is not None:
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 1.0


def render_still(
    output: Path,
    camera: str = "HeroCamera",
    samples: int = RENDER_SAMPLES,
    resolution_x: int = RENDER_RESOLUTION_X,
    resolution_y: int = RENDER_RESOLUTION_Y,
    hdri: Path | None = None,
) -> str:
    """Render a single still to ``output``. Returns the output path."""
    configure_cycles(samples=samples)
    RENDERS_DIR.mkdir(parents=True, exist_ok=True)

    cam = bpy.data.objects.get(camera)
    if cam is not None:
        bpy.context.scene.camera = cam

    bpy.context.scene.render.resolution_x = resolution_x
    bpy.context.scene.render.resolution_y = resolution_y
    bpy.context.scene.render.image_settings.file_format = RENDER_FORMAT
    bpy.context.scene.render.image_settings.color_mode = RENDER_COLOR_MODE
    bpy.context.scene.render.filepath = str(output)

    _apply_hdri(hdri)

    bpy.ops.render.render(write_still=True)
    return str(output)


def render_day_evening(hdri: Path | None = None) -> dict[str, str]:
    """Render day and evening hero stills. Returns {mode: path}."""
    RENDERS_DIR.mkdir(parents=True, exist_ok=True)
    paths = {}
    for mode, cam in (("day", "HeroCamera"), ("evening", "HeroCamera")):
        out = RENDERS_DIR / f"hero-{mode}.png"
        paths[mode] = render_still(out, camera=cam, hdri=hdri)
    return paths


if __name__ == "__main__":  # pragma: no cover
    configure_cycles()
    print("cycles configured:", bpy.context.scene.render.engine)

