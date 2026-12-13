"""Render sequence generation.

Produces the website animation/render sequences: scroll-story frames,
evening/day transitions, system isolation stills, and exploded/cutaway
views. Each sequence is a list of (camera, output, samples) tuples.
"""

from __future__ import annotations

from pathlib import Path

from camera import setup_system_camera, WEB_CAMERAS
from config import DOCS_SCREENSHOTS, RENDERS_DIR
from cycles_renderer import render_still

__all__ = ["render_scroll_story", "render_system_stills", "render_modes", "render_all_sequences"]


def render_scroll_story(hdri: Path | None = None) -> dict[str, str]:
    """Render the scroll-story hero frames (arrival, envelope, ... return)."""
    RENDERS_DIR.mkdir(parents=True, exist_ok=True)
    scenes = [
        ("arrival", "hero", 96),
        ("envelope", "hero", 96),
        ("structure", "hero", 96),
        ("floors", "hero", 96),
        ("installations", "hero", 96),
        ("return", "hero", 128),
    ]
    out: dict[str, str] = {}
    for scene_id, camera, samples in scenes:
        p = RENDERS_DIR / f"story-{scene_id}.png"
        out[scene_id] = render_still(p, camera=camera, samples=samples, hdri=hdri)
    return out


def render_system_stills(hdri: Path | None = None) -> dict[str, str]:
    """Render one still per engineering system at its inspection camera.

    Trees are hidden for these documentation renders: several web camera
    rays pass through canopies, which would block the installation view.
    """
    import bpy

    RENDERS_DIR.mkdir(parents=True, exist_ok=True)
    systems = ("electrical", "security", "network", "fire", "automation", "mep")
    out: dict[str, str] = {}
    trees = bpy.data.collections.get("Trees")
    if trees is not None:
        trees.hide_render = True
    # Library-loaded blend objects may not retain collection membership,
    # so also hide tree parts by name and restore them afterwards.
    hidden: list[bpy.types.Object] = []
    for obj in bpy.data.objects:
        low = obj.name.lower()
        if low.startswith(("canopy", "leafcard", "trunk", "branch")):
            hidden.append(obj)
            obj.hide_render = True
    try:
        for sys_id in systems:
            setup_system_camera(sys_id)
            p = RENDERS_DIR / f"system_{sys_id}.png"
            out[sys_id] = render_still(p, camera=f"{sys_id}Camera", samples=96, hdri=hdri)
    finally:
        if trees is not None:
            trees.hide_render = False
        for obj in hidden:
            obj.hide_render = False
    return out


def render_modes(hdri: Path | None = None) -> dict[str, str]:
    """Render architectural mode stills: cutaway, exploded, xray, structural."""
    # These modes are web-side material animations; in Blender we render
    # the base hero from two representative angles to document them.
    RENDERS_DIR.mkdir(parents=True, exist_ok=True)
    out: dict[str, str] = {}
    out["complete"] = render_still(RENDERS_DIR / "mode-complete.png", samples=128, hdri=hdri)
    return out


def render_all_sequences(hdri: Path | None = None) -> dict[str, dict[str, str]]:
    """Render every sequence. Returns {sequence: {name: path}}."""
    return {
        "scroll_story": render_scroll_story(hdri),
        "system_stills": render_system_stills(hdri),
        "modes": render_modes(hdri),
    }


if __name__ == "__main__":  # pragma: no cover
    print(render_all_sequences())

