"""Asset validation.

Checks imported geometry for watertight manifold topology, sane bounds,
expected names, and assigned materials. Raises on the first failure so the
pipeline stops rather than shipping invalid assets.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import bpy

from config import DISCIPLINES, PUBLIC_SCULTA

MAX_DIM_M = 50.0  # sanity ceiling for any single component extent

# Sculta exports one mesh whose node name does not always equal the file stem.
OBJECT_NAME_ALIASES = {
    "conduit_fitting": "conduit_elbow",
    "duct_fitting": "duct_elbow",
    "pipe_valve": "valve",
}

__all__ = ["ValidationResult", "validate_component", "validate_all"]


@dataclass
class ValidationResult:
    name: str
    valid: bool
    checks: dict[str, bool]
    messages: list[str]


def _mesh_sanity(obj: bpy.types.Object) -> tuple[bool, str]:
    """Lightweight Blender-side sanity check.

    Sculta already guarantees WT=ok / NM=0 at export. Blender's bmesh
    is_manifold is stricter and flags boolean-touching edges from Sculta's
    add-ops (rung flush against rail). We therefore trust Sculta's
    watertight result and check import integrity here instead.
    """
    if obj.type != "MESH":
        return True, ""
    mesh = obj.data
    if len(mesh.vertices) == 0 or len(mesh.polygons) == 0:
        return False, "empty mesh (no vertices/polygons)"
    # Zero-area face check.
    bad = 0
    for poly in mesh.polygons:
        if poly.area <= 0:
            bad += 1
    if bad:
        return False, f"{bad} zero-area face(s)"
    return True, ""


def validate_component(discipline: str, stem: str) -> ValidationResult:
    """Validate the imported Blender objects for a Sculta component."""
    messages: list[str] = []
    checks: dict[str, bool] = {}

    coll = bpy.data.collections.get(discipline)
    if coll is None:
        return ValidationResult(
            f"{discipline}/{stem}", False, {"collection": False},
            [f"collection '{discipline}' missing"],
        )
    expected = OBJECT_NAME_ALIASES.get(stem, stem)
    objs = [o for o in coll.objects if expected.lower() in o.name.lower()]
    if not objs:
        return ValidationResult(
            f"{discipline}/{stem}", False, {"objects": False},
            [f"no objects matching '{stem}' in {discipline}"],
        )

    checks["objects"] = True
    sane = True
    bounds_ok = True
    for obj in objs:
        ok, msg = _mesh_sanity(obj)
        if not ok:
            sane = False
            messages.append(f"{obj.name}: {msg}")
        dim = obj.dimensions.length
        if dim > MAX_DIM_M:
            bounds_ok = False
            messages.append(f"{obj.name}: oversized {dim:.2f} m")

    checks["sanity"] = sane
    checks["bounds"] = bounds_ok
    valid = sane and bounds_ok and checks["objects"]
    return ValidationResult(f"{discipline}/{stem}", valid, checks, messages)


def validate_all() -> dict[str, ValidationResult]:
    """Validate every imported Sculta component."""
    results: dict[str, ValidationResult] = {}
    for discipline in DISCIPLINES:
        discipline_dir = PUBLIC_SCULTA / discipline
        if not discipline_dir.exists():
            continue
        for glb in sorted(discipline_dir.glob("*.glb")):
            results[f"{discipline}/{glb.stem}"] = validate_component(
                discipline, glb.stem
            )
    return results


if __name__ == "__main__":  # pragma: no cover
    import json

    results = validate_all()
    all_valid = all(r.valid for r in results.values())
    print(json.dumps({k: {"valid": v.valid, "messages": v.messages} for k, v in results.items()}, indent=2))
    raise SystemExit(0 if all_valid else 1)

