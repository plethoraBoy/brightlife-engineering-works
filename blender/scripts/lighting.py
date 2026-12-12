"""Lighting configuration for the Blender scene.

Sets up a sun lamp matched to the CC0 puresky HDRI plus fill/rim lights.
Day and evening presets. Returns created lights for the renderer.
"""

from __future__ import annotations

from dataclasses import dataclass

import bpy

__all__ = ["LightingPreset", "setup_day", "setup_evening", "clear_lights"]


@dataclass
class LightingPreset:
    sun_energy: float
    sun_color: tuple[float, float, float]
    fill_energy: float
    fill_color: tuple[float, float, float]
    rim_energy: float
    rim_color: tuple[float, float, float]


DAY = LightingPreset(
    sun_energy=2.7,
    sun_color=(1.0, 0.97, 0.92),
    fill_energy=0.55,
    fill_color=(0.78, 0.83, 0.86),
    rim_energy=0.35,
    rim_color=(0.65, 0.72, 0.78),
)

EVENING = LightingPreset(
    sun_energy=0.8,
    sun_color=(1.0, 0.70, 0.48),
    fill_energy=0.22,
    fill_color=(0.55, 0.65, 0.73),
    rim_energy=0.9,
    rim_color=(1.0, 0.72, 0.48),
)


def clear_lights() -> None:
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)


def _create_light(name: str, kind: str, energy: float, color: tuple[float, float, float]) -> bpy.types.Object:
    light = bpy.data.lights.new(name, kind)
    light.energy = energy
    light.color = color
    obj = bpy.data.objects.new(name, light)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def setup_day() -> dict[str, bpy.types.Object]:
    """Configure daylight lighting."""
    clear_lights()
    sun = _create_light("Sun_Day", "SUN", DAY.sun_energy, DAY.sun_color)
    sun.rotation_euler = (0.78, 0.42, 0.18)
    fill = _create_light("Fill_Day", "AREA", DAY.fill_energy, DAY.fill_color)
    fill.location = (12, -8, 6)
    rim = _create_light("Rim_Day", "AREA", DAY.rim_energy, DAY.rim_color)
    rim.location = (-12, 8, 6)
    return {"sun": sun, "fill": fill, "rim": rim}


def setup_evening() -> dict[str, bpy.types.Object]:
    """Configure evening (warmer, lower) lighting."""
    clear_lights()
    sun = _create_light("Sun_Evening", "SUN", EVENING.sun_energy, EVENING.sun_color)
    sun.rotation_euler = (1.1, 0.9, -0.4)
    fill = _create_light("Fill_Evening", "AREA", EVENING.fill_energy, EVENING.fill_color)
    fill.location = (10, -6, 4)
    rim = _create_light("Rim_Evening", "AREA", EVENING.rim_energy, EVENING.rim_color)
    rim.location = (-10, 6, 4)
    return {"sun": sun, "fill": fill, "rim": rim}


if __name__ == "__main__":  # pragma: no cover
    setup_day()
    print("day lighting configured")
