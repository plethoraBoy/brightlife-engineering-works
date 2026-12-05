"""Montage renders/test/test_*.png into renders/test/contact-sheet.png.

Run with Blender (bundles numpy):
  blender -b --factory-startup --python blender/make_contact_sheet.py -- <dir> <out>
Reads images in fixed order: lowangle, threequarter, elevated.
"""

import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SRC_DIR = argv[0] if argv else "renders/test"
OUT = argv[1] if len(argv) > 1 else "renders/test/contact-sheet.png"
NAMES = ["test_lowangle.png", "test_threequarter.png", "test_elevated.png"]

arrays = []
for name in NAMES:
    img = bpy.data.images.load(f"{SRC_DIR}/{name}")
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    arrays.append(buf.reshape(h, w, 4))
    print(f"LOADED {name} {w}x{h}")

h = arrays[0].shape[0]
w_each = arrays[0].shape[1]
sheet = np.concatenate(arrays, axis=1)
out = bpy.data.images.new("ContactSheet", sheet.shape[1], h, alpha=False)
out.pixels.foreach_set(sheet.ravel().astype(np.float32))
out.filepath_raw = OUT
out.file_format = "PNG"
out.save()
print(f"CONTACT_SHEET {OUT} {sheet.shape[1]}x{h}")
