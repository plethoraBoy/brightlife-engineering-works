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
            data_to.collections = data_from.collections
        # Link loaded collections first so object membership (e.g. Trees)
        # is preserved for render-time collection hiding. The blend's master
        # collection (holding most objects) is skipped: linking it too would
        # keep objects visible even when their own collection is hidden.
        loaded = [c for c in data_to.collections if c is not None]
        loaded_objects = [o for o in data_to.objects if o is not None]
        master = None
        if loaded and loaded_objects:
            candidate = max(loaded, key=lambda c: len(c.objects))
            if len(candidate.objects) > 0.5 * len(loaded_objects):
                master = candidate
        linked_names: set[str] = set()
        for coll in loaded:
            if coll is master:
                continue
            if coll not in list(bpy.context.scene.collection.children):
                bpy.context.scene.collection.children.link(coll)
            linked_names.update(o.name for o in coll.objects)
        for obj in data_to.objects:
            if obj is not None and obj.name not in linked_names:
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

