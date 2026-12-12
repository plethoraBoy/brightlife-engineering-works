"""Web optimizer wrapper.

Runs external optimisation tools (glTF Transform CLI, meshopt, KTX2) on
exported GLBs. Tools are invoked via subprocess so they remain optional —
the pipeline degrades gracefully if a tool is not installed. Original
GLBs are never modified; optimized outputs sit alongside with a suffix.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

from config import PROJECT_ROOT

def _gltf_transform_cmd() -> list[str]:
    return [shutil.which("npx") or "npx", "-y", "@gltf-transform/cli@4.5.1"]


def gltf_transform(
    glb: Path,
    out: Path | None = None,
    draco: bool = True,
    meshopt: bool = False,
) -> str:
    """Optimise ``glb`` with glTF Transform. Returns output path.

    Hierarchy-preserving by design: flattening, joining, instancing,
    simplification, welding and texture recompression are disabled because
    the web scene depends on named floor groups and existing KTX2 textures.
    """
    if out is None:
        out = glb.with_name(glb.stem + ".opt.glb")
    method = "draco" if draco else "meshopt" if meshopt else "false"
    cmd = _gltf_transform_cmd() + [
        "optimize",
        str(glb),
        str(out),
        "--compress",
        method,
        "--flatten",
        "false",
        "--instance",
        "false",
        "--join",
        "false",
        "--palette",
        "false",
        "--simplify",
        "false",
        "--texture-compress",
        "false",
        "--weld",
        "false",
    ]
    try:
        result = subprocess.run(
            cmd,
            cwd=str(PROJECT_ROOT),
            capture_output=True,
            text=True,
            timeout=300,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"glTF Transform timed out for {glb.name}") from exc
    if result.returncode != 0:
        raise RuntimeError(f"glTF Transform failed: {result.stderr or result.stdout}")
    return str(out)


def ktx2_texture(image: Path, out: Path | None = None) -> str:
    """Compress a texture image to KTX2 with the KTX-Software ``toktx`` CLI."""
    toktx = shutil.which("toktx")
    if toktx is None:
        raise FileNotFoundError("toktx not found on PATH; set KTX-Software/bin on PATH")
    if out is None:
        out = image.with_suffix(".ktx2")
    cmd = [
        toktx,
        "--t2",
        "--encode",
        "uastc",
        "--uastc_quality",
        "2",
        "--genmipmap",
        str(out),
        str(image),
    ]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=300, check=False)
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"KTX2 compression timed out for {image.name}") from exc
    if result.returncode != 0:
        raise RuntimeError(f"KTX2 compression failed: {result.stderr or result.stdout}")
    return str(out)


if __name__ == "__main__":  # pragma: no cover
    print("web optimizer module ready")

