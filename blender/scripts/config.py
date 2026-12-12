"""Pipeline configuration.

Central place for paths, dimensions, material names and render settings so
the rest of the pipeline does not contain hardcoded machine-specific values.
Override via environment variables.
"""

from __future__ import annotations

import os
from pathlib import Path

# --------------------------------------------------------------------------- #
# Project layout (relative to this file -> blender/scripts -> blender -> root)
# --------------------------------------------------------------------------- #
SCRIPTS_DIR = Path(__file__).resolve().parent
BLENDER_DIR = SCRIPTS_DIR.parent
PROJECT_ROOT = BLENDER_DIR.parent

# Output directories
PUBLIC_3D = PROJECT_ROOT / "public" / "3d"
PUBLIC_SCULTA = PUBLIC_3D / "sculta"
ASSETS_BAKED = PROJECT_ROOT / "assets" / "baked"
ASSETS_HDRI = PROJECT_ROOT / "assets" / "hdri"
DOCS_SCREENSHOTS = PROJECT_ROOT / "docs" / "screenshots"
RENDERS_DIR = PROJECT_ROOT / "renders"

# --------------------------------------------------------------------------- #
# External executables (env-overridable)
# --------------------------------------------------------------------------- #
BLENDER_BIN = Path(os.environ.get("BRIGHTLIFE_BLENDER", "blender"))
SCULTA_CMD = os.environ.get("BRIGHTLIFE_SCULTA_CMD", "npx -y sculta-3d")

# --------------------------------------------------------------------------- #
# Building grid (must match src/three/BuildingModel.tsx exactly)
# --------------------------------------------------------------------------- #
FLOOR_HEIGHT = 3.2
FLOOR_COUNT = 6
BUILDING_WIDTH = 16.0
BUILDING_DEPTH = 11.0

# --------------------------------------------------------------------------- #
# Render settings
# --------------------------------------------------------------------------- #
RENDER_RESOLUTION_X = 1920
RENDER_RESOLUTION_Y = 1080
RENDER_SAMPLES = 128
RENDER_FORMAT = "PNG"
RENDER_COLOR_MODE = "RGBA"

# --------------------------------------------------------------------------- #
# KTX2 / Draco
# --------------------------------------------------------------------------- #
KTX2_DIR = PROJECT_ROOT / "public" / "ktx2"
DRACO_DIR = PROJECT_ROOT / "public" / "draco"

# --------------------------------------------------------------------------- #
# Sculta disciplines (engineering component categories)
# --------------------------------------------------------------------------- #
DISCIPLINES = (
    "electrical",
    "security",
    "network",
    "fire",
    "automation",
    "mep",
)

__all__ = [
    "SCRIPTS_DIR",
    "BLENDER_DIR",
    "PROJECT_ROOT",
    "PUBLIC_3D",
    "PUBLIC_SCULTA",
    "ASSETS_BAKED",
    "ASSETS_HDRI",
    "DOCS_SCREENSHOTS",
    "RENDERS_DIR",
    "BLENDER_BIN",
    "SCULTA_CMD",
    "FLOOR_HEIGHT",
    "FLOOR_COUNT",
    "BUILDING_WIDTH",
    "BUILDING_DEPTH",
    "RENDER_RESOLUTION_X",
    "RENDER_RESOLUTION_Y",
    "RENDER_SAMPLES",
    "RENDER_FORMAT",
    "RENDER_COLOR_MODE",
    "KTX2_DIR",
    "DRACO_DIR",
    "DISCIPLINES",
]
