#!/usr/bin/env python3
"""Top-level Brightlife 3D asset pipeline.

Orchestrates:
  1. Sculta geometry export (Node, outside Blender)
  2. Blender Python pipeline (import, materials, bake, render, GLB export)

Usage:
    python blender/run_pipeline.py [--no-sculta] [--no-render] [--no-glb]
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent



def run_sculta_export() -> int:
    """Run the Sculta export step outside Blender."""
    script = PROJECT_ROOT / "blender" / "scripts" / "sculta_runner.py"
    cmd = [sys.executable, str(script), "--all"]
    print("[pipeline] Sculta export: npx -y sculta-3d per component")
    result = subprocess.run(cmd, cwd=str(PROJECT_ROOT))
    return result.returncode


def resolve_blender_bin() -> Path:
    """Resolve Blender without assuming one machine layout."""
    configured = os.environ.get("BRIGHTLIFE_BLENDER")
    candidates: list[Path] = []
    if configured:
        candidates.append(Path(configured).expanduser())
    on_path = shutil.which("blender")
    if on_path:
        candidates.append(Path(on_path))
    if sys.platform.startswith("win"):
        program_files = Path(os.environ.get("ProgramFiles", r"C:\Program Files"))
        candidates.extend(sorted((program_files / "Blender Foundation").glob("Blender */blender.exe"), reverse=True))
        temp_root = Path(os.environ.get("TEMP", ""))
        candidates.extend(sorted((temp_root / "opencode").glob("blender-*/*/blender.exe"), reverse=True))
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    raise FileNotFoundError(
        "Blender executable not found. Set BRIGHTLIFE_BLENDER to blender.exe "
        "or add Blender to PATH."
    )


def run_blender_pipeline(
    sculta_export: bool = True,
    bake_maps: bool = True,
    render_stills: bool = True,
    export_glb: bool = True,
) -> int:
    """Run the Blender Python pipeline headlessly."""
    blender_bin = resolve_blender_bin()
    pipeline_script = PROJECT_ROOT / "blender" / "scripts" / "pipeline.py"
    source_blend = PROJECT_ROOT / "blender" / "source.blend"
    args = [
        str(blender_bin),
        "-b",
        "--factory-startup",
        "--python",
        str(pipeline_script),
        "--",
        f"--sculta-export={int(sculta_export)}",
        f"--bake-maps={int(bake_maps)}",
        f"--render-stills={int(render_stills)}",
        f"--export-glb={int(export_glb)}",
    ]
    if source_blend.is_file():
        args.append(f"--blend={source_blend}")
    print(f"[pipeline] Blender: {blender_bin}")
    result = subprocess.run(args, cwd=str(PROJECT_ROOT))
    return result.returncode


def main() -> None:
    parser = argparse.ArgumentParser(description="Brightlife 3D asset pipeline")
    parser.add_argument("--no-sculta", action="store_true", help="skip Sculta export")
    parser.add_argument("--no-bake", action="store_true", help="skip texture baking")
    parser.add_argument("--no-render", action="store_true", help="skip Cycles stills")
    parser.add_argument("--no-glb", action="store_true", help="skip GLB export")
    args = parser.parse_args()

    rc = 0
    if not args.no_sculta:
        rc = run_sculta_export()
        if rc != 0:
            print("[pipeline] Sculta export failed; continuing with Blender step")
    rc = run_blender_pipeline(
        sculta_export=not args.no_sculta,
        bake_maps=not args.no_bake,
        render_stills=not args.no_render,
        export_glb=not args.no_glb,
    )
    sys.exit(rc)


if __name__ == "__main__":
    main()
