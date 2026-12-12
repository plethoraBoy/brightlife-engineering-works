"""Sculta geometry runner.

Invokes the Sculta CLI (via ``npx -y sculta-3d``) to generate engineering
component GLBs from Sculta-Pipe scripts, then copies them into
``public/3d/sculta/<discipline>/`` for the Blender importer and the web
Three.js scene.

Sculta is the geometry engine per the project architecture:
RUST = SCULTA GEOMETRY ENGINE. Blender remains the material/bake/render
environment; Sculta never replaces Blender.
"""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

from config import PROJECT_ROOT, PUBLIC_SCULTA, SCULTA_CMD, DISCIPLINES


def sculta_cmd() -> list[str]:
    """Return the Sculta CLI invocation as a list."""
    parts = SCULTA_CMD.split()
    if parts and parts[0] == "npx":
        parts[0] = shutil.which("npx") or parts[0]
    return parts


def export_component(script: Path, out: Path, strict: bool = True) -> dict:
    """Export a single Sculta-Pipe script to a GLB.

    Returns the parsed stdout summary dict from Sculta. Raises on non-zero
    exit so callers can fail fast on invalid geometry.
    """
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = sculta_cmd() + [
        "eval",
        "--strict",
        "--out",
        str(out),
        str(script),
    ]
    result = subprocess.run(
        cmd,
        cwd=str(PROJECT_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"Sculta export failed for {script.name}: {result.stderr or result.stdout}"
        )
    # Sculta prints summary lines; parse the last "OK ..." line for metadata.
    summary = {}
    for line in result.stdout.splitlines():
        if line.startswith("OK"):
            parts = line.split()
            try:
                summary["parts"] = int(parts[1].split("=")[1])
            except (IndexError, ValueError):
                pass
    return summary


def export_all() -> dict[str, dict]:
    """Export every component in ``sculta/components/<discipline>/``.

    Returns a mapping of component name -> export summary.
    """
    sculta_root = PROJECT_ROOT / "sculta"
    results: dict[str, dict] = {}
    for discipline in DISCIPLINES:
        discipline_dir = sculta_root / "components" / discipline
        if not discipline_dir.exists():
            continue
        for script in sorted(discipline_dir.glob("*.sculta")):
            out = PUBLIC_SCULTA / discipline / f"{script.stem}.glb"
            try:
                results[f"{discipline}/{script.stem}"] = export_component(script, out)
            except RuntimeError as exc:
                results[f"{discipline}/{script.stem}"] = {"error": str(exc)}
    return results


if __name__ == "__main__":  # pragma: no cover - manual CLI use
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "--all":
        out = export_all()
        print(json.dumps(out, indent=2))
    else:
        print("Usage: python sculta_runner.py --all")

