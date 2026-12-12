"""Web optimizer wrapper.

Runs external optimisation tools (glTF Transform CLI, meshopt, KTX2) on
exported GLBs. Tools are invoked via subprocess so they remain optional —
the pipeline degrades gracefully if a tool is not installed. Original
GLBs are never modified; optimized outputs sit alongside with a suffix.
"""

from __future__ import annotations

import subprocess
from pathlib import Path

from config import PROJECT_ROOT

GLTF_TRANSFORM_CMD = ["npx", "-y", "@gltf-transform/cli"]


def gltf_transform(
    glb: Path,
    out: Path | None = None,
    draco: bool = True,
    meshopt: bool = True,
) -> str:
    """Optimise ``glb`` with glTF Transform. Returns output path."""
    if out is None:
        out = glb.with_name(glb.stem + ".opt.glb")
    cmd = list(GLTF_TRANSFORM_CMD) + ["optimize", str(glb), str(out)]
    if draco:
        cmd += ["--draco.compressionLevel", "7"]
    if meshopt:
        cmd += ["--meshopt.compressionLevel", "7"]
    result = subprocess.run(cmd, cwd=str(PROJECT_ROOT), capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"glTF Transform failed: {result.stderr or result.stdout}")
    return str(out)


def ktx2_texture(image: Path, out: Path | None = None) -> str:
    """Compress a texture image to KTX2 via the KTX-Software CLI if present."""
    if out is None:
        out = image.with_suffix(".ktx2")
    cmd = ["tex", "make", "ktx2", "--t2", "--q", "bc5", str(image), str(out)]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"KTX2 compression failed: {result.stderr or result.stdout}")
    return str(out)


if __name__ == "__main__":  # pragma: no cover
    print("web optimizer module ready")

