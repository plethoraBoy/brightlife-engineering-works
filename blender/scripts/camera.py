"""Camera setup for the Blender scene.

Configures the hero camera and per-system inspection cameras matching the
web Three.js coordinates in src/lib/content.ts (converted Blender Z-up to
web Y-up).
"""

from __future__ import annotations

from dataclasses import dataclass

import bpy
from mathutils import Vector

# Web camera coords (content.ts) are [x, y-up, z] exactly as authored there.
# Blender mapping (inverse of Blender->web (x, z, -y)): (web_x, -web_z, web_y).

WEB_CAMERAS = {
    "hero": {"position": (33, 19.5, 42), "target": (0, 8.8, 0), "lens": 35},
    "electrical": {"position": (-13, 7.5, 9), "target": (-4.3, 2.2, -2.6), "lens": 35},
    "security": {"position": (9, 6.5, 10), "target": (3.2, 2.1, -2.8), "lens": 35},
    "network": {"position": (11, 5.5, 8.5), "target": (5.4, 1.7, -2.9), "lens": 35},
    "fire": {"position": (12, 12, 13), "target": (0, 8.4, 1.2), "lens": 35},
    "automation": {"position": (8, 7, 14), "target": (1.2, 4.4, 3.8), "lens": 35},
    "mep": {"position": (15, 15, 17), "target": (0, 12.4, 0.4), "lens": 35},
}

__all__ = ["setup_hero_camera", "setup_system_camera", "list_cameras"]


def _web_to_blender(position: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = position
    return (x, -z, y)


def _look_at(obj: bpy.types.Object, target: tuple[float, float, float]) -> None:
    direction = Vector(_web_to_blender(target)) - obj.location
    rot_quat = direction.to_track_quat("-Z", "Y")
    obj.rotation_euler = rot_quat.to_euler()


def setup_hero_camera() -> bpy.types.Object:
    """Create/refresh the hero camera matching the web default view."""
    cam_data = bpy.data.cameras.new("HeroCamera")
    cam_data.lens = WEB_CAMERAS["hero"]["lens"]
    obj = bpy.data.objects.new("HeroCamera", cam_data)
    obj.location = _web_to_blender(WEB_CAMERAS["hero"]["position"])
    _look_at(obj, WEB_CAMERAS["hero"]["target"])
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.scene.camera = obj
    return obj


def setup_system_camera(system_id: str) -> bpy.types.Object | None:
    """Create a camera for a system inspection matching content.ts."""
    spec = WEB_CAMERAS.get(system_id)
    if spec is None:
        return None
    cam_data = bpy.data.cameras.new(f"{system_id}Camera")
    cam_data.lens = spec["lens"]
    obj = bpy.data.objects.new(f"{system_id}Camera", cam_data)
    obj.location = _web_to_blender(spec["position"])
    _look_at(obj, spec["target"])
    bpy.context.scene.collection.objects.link(obj)
    return obj


def list_cameras() -> list[str]:
    return [o.name for o in bpy.data.objects if o.type == "CAMERA"]


if __name__ == "__main__":  # pragma: no cover
    setup_hero_camera()
    print(f"cameras: {list_cameras()}")
