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


def run_blender_pipeline(
    sculta_export: bool = True,
    bake_maps: bool = True,
    render_stills: bool = True,
    export_glb: bool = True,
) -> int:
    """Run the Blender Python pipeline headlessly."""
    blender_bin = (
        Path(r"C:\Users\Admin\AppData\Local\Temp\opencode\blender-latest\blender-5.1.0-windows-x64\blender.exe")
        if Path(r"C:\Users\Admin\AppData\Local\Temp\opencode\blender-latest\blender-5.1.0-windows-x64\blender.exe").exists()
        else "blender"
    )
    pipeline_script = PROJECT_ROOT / "blender" / "scripts" / "pipeline.py"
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
    print(f"[pipeline] Blender: {blender_bin}")
    result = subprocess.run(args, cwd=str(PROJECT_ROOT))
    return result.returncode


def main() -> None:
    parser = argparse.ArgumentParser(description="Brightlife 3D asset pipeline")
    parser.add_argument("--no-sculta", action="store_true", help="skip Sculta export")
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
        bake_maps=True,
        render_stills=not args.no_render,
        export_glb=not args.no_glb,
    )
    sys.exit(rc)


if __name__ == "__main__":
    main()
