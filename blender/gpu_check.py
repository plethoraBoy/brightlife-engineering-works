"""Verify Blender version and Cycles GPU device detection."""

import bpy

print("BLENDER_VERSION", bpy.app.version_string)
prefs = bpy.context.preferences.addons["cycles"].preferences
chosen = None
for dtype in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
    try:
        prefs.compute_device_type = dtype
        chosen = dtype
        break
    except Exception as exc:  # noqa: BLE001
        print(f"TYPE_{dtype}_FAILED {exc}")
print("COMPUTE_DEVICE_TYPE", chosen)
if hasattr(prefs, "refresh_devices"):
    prefs.refresh_devices()
print("DEVICES_BEGIN")
for d in prefs.devices:
    print(f"DEVICE type={d.type} name={d.name} use={d.use}")
print("DEVICES_END")
