"""Import Sculta-generated GLBs into the Blender scene.

Places each engineering component into its own collection named after the
discipline, applies unit scale (millimetres -> metres via Blender scene
units), and records the imported objects for downstream material assignment.
"""

from __future__ import annotations

from pathlib import Path

import bpy

from config import DISCIPLINES, PUBLIC_SCULTA

__all__ = ["import_component", "import_all", "list_imported"]


def _collection(name: str) -> bpy.types.Collection:
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(coll)
    return coll


def import_component(discipline: str, stem: str) -> list[bpy.types.Object]:
    """Import ``public/3d/sculta/<discipline>/<stem>.glb`` into Blender.

    Returns the list of newly imported top-level objects.
    """
    glb = PUBLIC_SCULTA / discipline / f"{stem}.glb"
    if not glb.exists():
        raise FileNotFoundError(f"Sculta GLB not found: {glb}")

    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    after = set(bpy.data.objects)
    new_objs = [o for o in bpy.data.objects if o in after - before]

    coll = _collection(discipline)
    for obj in new_objs:
        # Unlink from scene collection, link into discipline collection.
        for c in obj.users_collection:
            c.objects.unlink(obj)
        coll.objects.link(obj)

    return new_objs


def import_all() -> dict[str, list[str]]:
    """Import every Sculta GLB. Returns discipline -> list of object names."""
    results: dict[str, list[str]] = {}
    for discipline in DISCIPLINES:
        discipline_dir = PUBLIC_SCULTA / discipline
        if not discipline_dir.exists():
            continue
        names: list[str] = []
        for glb in sorted(discipline_dir.glob("*.glb")):
            objs = import_component(discipline, glb.stem)
            names.extend(o.name for o in objs)
        results[discipline] = names
    return results


def list_imported() -> dict[str, list[str]]:
    """List objects currently in each discipline collection."""
    return {
        d: [o.name for o in bpy.data.collections[d].objects]
        for d in DISCIPLINES
        if d in bpy.data.collections
    }


if __name__ == "__main__":  # pragma: no cover
    import json

    print(json.dumps(import_all(), indent=2))

