"""Convert renders/final/*.png to 2400px-wide WebP copies in renders/web.

Run with Blender:
  blender -b --factory-startup --python blender/to_webp.py -- <src_dir> <out_dir> [width]
"""

import glob
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SRC = argv[0] if argv else "renders/final"
OUT = argv[1] if len(argv) > 1 else "renders/web"
WIDTH = int(argv[2]) if len(argv) > 2 else 2400
os.makedirs(OUT, exist_ok=True)

for path in sorted(glob.glob(os.path.join(SRC, "*.png"))):
    img = bpy.data.images.load(path)
    w, h = img.size
    if w > WIDTH:
        img.scale(WIDTH, max(1, round(h * WIDTH / w)))
    base = os.path.splitext(os.path.basename(path))[0]
    out_path = os.path.join(OUT, base + ".webp")
    img.filepath_raw = out_path
    img.file_format = "WEBP"
    img.save()
    print(f"WEBP {out_path} {os.path.getsize(out_path)} bytes")
print("TO_WEBP_DONE")
