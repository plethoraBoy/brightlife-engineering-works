"""Scene assembly.

Brings the Blender building model and imported Sculta engineering
components into one coherent scene with collections, units (metres), and
placement of engineering components on the appropriate floors.
"""

from __future__ import annotations

from pathlib import Path

import bpy
from mathutils import Vector

from config import BUILDING_DEPTH, BUILDING_WIDTH, FLOOR_COUNT, FLOOR_HEIGHT, PUBLIC_3D

__all__ = ["setup_units", "place_component_on_floor", "assemble_scene"]


def setup_units() -> None:
    """Set Blender scene units to metres (matching the web grid)."""
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1.0


def place_component_on_floor(
    obj: bpy.types.Object, floor: int, position: tuple[float, float]
) -> None:
    """Position an object on floor ``floor`` (0-based) at x,z position."""
    obj.location = (position[0], floor * FLOOR_HEIGHT, position[1])


def assemble_scene(blend_path: Path | None = None) -> dict[str, int]:
    """Assemble the full scene: units + building + Sculta components.

    Returns counts of objects placed per discipline.
    """
    setup_units()
    counts: dict[str, int] = {}

    # Optionally load a building blend (kept separate from this script's
    # own generated geometry so the pipeline can run headlessly).
    if blend_path is not None and blend_path.exists():
        with bpy.data.libraries.load(str(blend_path), link=False) as (data_from, data_to):
            data_to.objects = data_from.objects
        for obj in data_to.objects:
            if obj is not None:
                bpy.context.scene.collection.objects.link(obj)

    # Refresh collection membership counts after linking library objects.
    bpy.context.view_layer.update()

    # Sculta components are imported by import_assets; here we just count
    # what's already in discipline collections.
    for discipline in bpy.data.collections:
        counts[discipline.name] = len(discipline.objects)

    return counts


if __name__ == "__main__":  # pragma: no cover
    print(assemble_scene())

