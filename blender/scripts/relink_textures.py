"""Relink the blend's external textures to stable project paths.

The original source.blend references Poly Haven maps from a temp folder that
no longer exists. This script:
  1. Regenerates the two missing leaf textures procedurally (project-authored,
     not photogrammetry) into assets/textures/project/.
  2. Repoints every image to assets/textures/polyhaven/ (CC0 Poly Haven) or
     assets/textures/project/ when a matching file exists.
  3. Reports anything still missing.
  4. Saves a NEW file (default blender/production/source-v2.blend) and never
     overwrites source.blend.

Run:
    blender -b --factory-startup --python blender/scripts/relink_textures.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
SOURCE = PROJECT_ROOT / "blender" / "source.blend"
OUTPUT = PROJECT_ROOT / "blender" / "production" / "source-v2.blend"
PH_TEXTURES = PROJECT_ROOT / "assets" / "textures" / "polyhaven"
PROJ_TEXTURES = PROJECT_ROOT / "assets" / "textures" / "project"


def _save_image(img: bpy.types.Image, path: Path, fmt: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.filepath_raw = str(path)
    img.file_format = fmt
    img.save()
    print(f"generated {path.name} -> {path}")


def generate_leaf_textures() -> None:
    """Procedural leaf mottle + alpha. Project-authored, not a scanned asset."""
    PROJ_TEXTURES.mkdir(parents=True, exist_ok=True)
    size = 256
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size

    # Mottle: layered sine noise in green tones.
    noise = (
        0.5
        + 0.25 * np.sin(xx * 21.0 + np.sin(yy * 13.0) * 2.0)
        + 0.25 * np.sin(yy * 17.0 + np.cos(xx * 9.0) * 2.0)
    )
    mottle_rgb = np.stack(
        [0.10 + 0.10 * noise, 0.22 + 0.25 * noise, 0.08 + 0.08 * noise], axis=-1
    )
    mottle = bpy.data.images.new("leaf_mottle_gen", width=size, height=size, alpha=False)
    rgba = np.concatenate([mottle_rgb, np.ones((size, size, 1), np.float32)], axis=-1)
    mottle.pixels.foreach_set(rgba.ravel())
    _save_image(mottle, PROJ_TEXTURES / "leaf_mottle.jpg", "JPEG")
    bpy.data.images.remove(mottle)

    # Alpha: leaf-shaped mask (ellipse with pointed tip), soft edge.
    cx, cy = 0.5, 0.5
    nx = (xx - cx) / 0.34
    ny = (yy - cy) / 0.46
    tip = np.clip(1.0 - np.abs(yy - cy) * 2.2, 0.0, 1.0)
    shape = nx**2 + (ny / (0.35 + 0.65 * tip)) ** 2
    alpha = np.clip((1.0 - shape) * 6.0, 0.0, 1.0)
    vein = 1.0 - np.abs(xx - cx) * 8.0
    alpha *= np.clip(1.0 - np.abs(np.sin((yy - cy) * 14.0 + np.abs(xx - cx) * 8.0)) * 0.15 * (vein > 0), 0, 1)
    leaf = bpy.data.images.new("leaf_alpha_gen", width=size, height=size, alpha=True)
    rgba = np.stack(
        [np.full((size, size), 0.16), np.full((size, size), 0.30), np.full((size, size), 0.12), alpha],
        axis=-1,
    )
    leaf.pixels.foreach_set(rgba.astype(np.float32).ravel())
    _save_image(leaf, PROJ_TEXTURES / "leaf_alpha.png", "PNG")
    bpy.data.images.remove(leaf)


def relink() -> None:
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    if not (PROJ_TEXTURES / "leaf_alpha.png").exists() or not (PROJ_TEXTURES / "leaf_mottle.jpg").exists():
        generate_leaf_textures()

    candidates = {p.name: p for p in PH_TEXTURES.glob("*")}
    candidates.update({p.name: p for p in PROJ_TEXTURES.glob("*")})

    relinked, missing = [], []
    for img in bpy.data.images:
        if img.packed_file is not None or img.type != "IMAGE":
            continue
        name = Path(img.filepath.replace("\\", "/")).name
        target = candidates.get(name)
        if target is not None:
            img.filepath = str(target)
            img.reload()
            relinked.append(f"{img.name} -> {target.name}")
        elif name:
            missing.append(f"{img.name} ({name})")

    print("RELINKED:", len(relinked))
    for line in relinked:
        print("  ", line)
    print("MISSING:", len(missing))
    for line in missing:
        print("  ", line)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT))
    print(f"saved production blend: {OUTPUT}")


if __name__ == "__main__":
    relink()
