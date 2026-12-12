"""PBR material library.

Defines reusable, physically-plausible material recipes keyed by name.
Each recipe returns a Blender material with a principled BSDF configured
for the named surface type. Colours are sRGB linear-friendly defaults.

These are *illustrative* architectural materials — not manufacturer data.
"""

from __future__ import annotations

import bpy

__all__ = [
    "MATERIAL_LIBRARY",
    "get_material",
    "apply_material",
]

# name -> (base_color, roughness, metallic, ior, transmission, alpha)
MATERIAL_LIBRARY: dict[str, tuple[tuple[float, float, float], float, float, float, float, float]] = {
    # --- Electrical ---
    "db_case": ((0.78, 0.76, 0.72), 0.55, 0.10, 1.45, 0.0, 1.0),
    "db_door": ((0.72, 0.70, 0.66), 0.45, 0.15, 1.45, 0.0, 1.0),
    "db_busbar": ((0.85, 0.80, 0.65), 0.25, 0.90, 1.45, 0.0, 1.0),
    "db_mcb": ((0.30, 0.33, 0.31), 0.50, 0.40, 1.45, 0.0, 1.0),
    "db_label": ((0.92, 0.90, 0.85), 0.70, 0.00, 1.45, 0.0, 1.0),
    "switchgear_case": ((0.75, 0.73, 0.69), 0.50, 0.12, 1.45, 0.0, 1.0),
    "switchgear_plinth": ((0.45, 0.44, 0.41), 0.60, 0.25, 1.45, 0.0, 1.0),
    "switchgear_door": ((0.70, 0.68, 0.64), 0.48, 0.18, 1.45, 0.0, 1.0),
    "switchgear_handle": ((0.55, 0.52, 0.48), 0.20, 0.90, 1.45, 0.0, 1.0),
    "switchgear_louvre": ((0.50, 0.48, 0.44), 0.55, 0.30, 1.45, 0.0, 1.0),
    "circuit_breaker_body": ((0.28, 0.31, 0.29), 0.55, 0.35, 1.45, 0.0, 1.0),
    "circuit_breaker_handle": ((0.12, 0.42, 0.18), 0.60, 0.05, 1.45, 0.0, 1.0),
    "circuit_breaker_terminal": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "junction_box_case": ((0.80, 0.78, 0.74), 0.50, 0.08, 1.45, 0.0, 1.0),
    "junction_box_lid": ((0.74, 0.72, 0.68), 0.52, 0.10, 1.45, 0.0, 1.0),
    "junction_box_gland": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "cable_tray_rail": ((0.78, 0.76, 0.72), 0.50, 0.15, 1.45, 0.0, 1.0),
    "cable_tray_rung": ((0.72, 0.70, 0.66), 0.55, 0.12, 1.45, 0.0, 1.0),
    "conduit_pipe": ((0.22, 0.24, 0.22), 0.85, 0.10, 1.45, 0.0, 1.0),
    "conduit_coupling": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "mounting_bracket": ((0.82, 0.80, 0.76), 0.30, 0.75, 1.45, 0.0, 1.0),

    # --- Security ---
    "dome_base": ((0.72, 0.70, 0.66), 0.50, 0.20, 1.45, 0.0, 1.0),
    "dome_shell": ((0.85, 0.82, 0.78), 0.45, 0.05, 1.45, 0.0, 1.0),
    "dome_lens": ((0.12, 0.16, 0.18), 0.08, 0.90, 1.45, 0.0, 1.0),
    "bullet_body": ((0.68, 0.66, 0.62), 0.55, 0.30, 1.45, 0.0, 1.0),
    "bullet_shield": ((0.58, 0.56, 0.52), 0.50, 0.25, 1.45, 0.0, 1.0),
    "bullet_lens": ((0.10, 0.14, 0.16), 0.06, 0.95, 1.45, 0.0, 1.0),
    "bullet_arm": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "camera_bracket": ((0.82, 0.80, 0.76), 0.30, 0.75, 1.45, 0.0, 1.0),
    "camera_bracket_joint": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "access_reader_case": ((0.22, 0.24, 0.22), 0.55, 0.15, 1.45, 0.0, 1.0),
    "access_reader_window": ((0.08, 0.12, 0.14), 0.05, 0.90, 1.45, 0.0, 1.0),
    "access_reader_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "door_controller_case": ((0.78, 0.76, 0.72), 0.50, 0.10, 1.45, 0.0, 1.0),
    "door_controller_lid": ((0.72, 0.70, 0.66), 0.52, 0.12, 1.45, 0.0, 1.0),
    "door_controller_terminal": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "security_enclosure_case": ((0.80, 0.78, 0.74), 0.50, 0.08, 1.45, 0.0, 1.0),
    "security_enclosure_lid": ((0.74, 0.72, 0.68), 0.52, 0.10, 1.45, 0.0, 1.0),

    # --- Network ---
    "server_cabinet_frame": ((0.18, 0.19, 0.17), 0.50, 0.40, 1.45, 0.0, 1.0),
    "server_cabinet_door": ((0.15, 0.16, 0.14), 0.55, 0.35, 1.45, 0.0, 1.0),
    "server_cabinet_side": ((0.15, 0.16, 0.14), 0.55, 0.35, 1.45, 0.0, 1.0),
    "server_cabinet_rail": ((0.30, 0.32, 0.29), 0.30, 0.75, 1.45, 0.0, 1.0),
    "network_rack_frame": ((0.18, 0.19, 0.17), 0.50, 0.40, 1.45, 0.0, 1.0),
    "network_rack_rail": ((0.30, 0.32, 0.29), 0.30, 0.75, 1.45, 0.0, 1.0),
    "network_rack_shelf": ((0.25, 0.27, 0.24), 0.50, 0.40, 1.45, 0.0, 1.0),
    "ethernet_switch_chassis": ((0.28, 0.30, 0.28), 0.55, 0.35, 1.45, 0.0, 1.0),
    "ethernet_switch_port": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "ethernet_switch_uplink": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "ethernet_switch_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "patch_panel_chassis": ((0.30, 0.32, 0.29), 0.55, 0.40, 1.45, 0.0, 1.0),
    "patch_panel_port": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "patch_panel_manager": ((0.28, 0.30, 0.28), 0.55, 0.35, 1.45, 0.0, 1.0),
    "fibre_case": ((0.80, 0.78, 0.74), 0.50, 0.08, 1.45, 0.0, 1.0),
    "fibre_lid": ((0.74, 0.72, 0.68), 0.52, 0.10, 1.45, 0.0, 1.0),
    "fibre_tray": ((0.85, 0.82, 0.78), 0.50, 0.10, 1.45, 0.0, 1.0),
    "cable_manager_case": ((0.28, 0.30, 0.28), 0.55, 0.35, 1.45, 0.0, 1.0),
    "cable_manager_finger": ((0.22, 0.24, 0.22), 0.60, 0.30, 1.45, 0.0, 1.0),
    "cable_manager_cover": ((0.28, 0.30, 0.28), 0.55, 0.35, 1.45, 0.0, 1.0),
    "structured_route": ((0.12, 0.14, 0.12), 0.90, 0.05, 1.45, 0.0, 1.0),

    # --- Fire ---
    "smoke_detector_base": ((0.80, 0.78, 0.74), 0.50, 0.05, 1.45, 0.0, 1.0),
    "smoke_detector_chamber": ((0.22, 0.24, 0.22), 0.85, 0.10, 1.45, 0.0, 1.0),
    "smoke_detector_led": ((0.42, 0.12, 0.12), 0.08, 0.00, 1.45, 0.0, 1.0),
    "heat_detector_base": ((0.80, 0.78, 0.74), 0.50, 0.05, 1.45, 0.0, 1.0),
    "heat_detector_element": ((0.22, 0.24, 0.22), 0.85, 0.10, 1.45, 0.0, 1.0),
    "heat_detector_led": ((0.42, 0.12, 0.12), 0.08, 0.00, 1.45, 0.0, 1.0),
    "manual_call_point_case": ((0.92, 0.08, 0.06), 0.50, 0.05, 1.45, 0.0, 1.0),
    "manual_call_point_glass": ((0.85, 0.92, 0.95), 0.08, 0.10, 1.45, 0.55, 0.9),
    "manual_call_point_button": ((0.92, 0.08, 0.06), 0.55, 0.05, 1.45, 0.0, 1.0),
    "alarm_sounder_case": ((0.92, 0.08, 0.06), 0.55, 0.10, 1.45, 0.0, 1.0),
    "alarm_sounder_grille": ((0.70, 0.68, 0.64), 0.25, 0.85, 1.45, 0.0, 1.0),
    "fire_panel_case": ((0.78, 0.76, 0.72), 0.55, 0.10, 1.45, 0.0, 1.0),
    "fire_panel_door": ((0.72, 0.70, 0.66), 0.45, 0.15, 1.45, 0.0, 1.0),
    "fire_panel_display": ((0.05, 0.10, 0.08), 0.85, 0.10, 1.45, 0.0, 1.0),
    "fire_panel_button": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "sprinkler_inlet": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "sprinkler_deflector": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "sprinkler_escutcheon": ((0.85, 0.80, 0.68), 0.30, 0.75, 1.45, 0.0, 1.0),
    "sprinkler_pipe": ((0.78, 0.76, 0.72), 0.30, 0.75, 1.45, 0.0, 1.0),
    "sprinkler_coupling": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "emergency_luminaire_case": ((0.78, 0.76, 0.72), 0.55, 0.10, 1.45, 0.0, 1.0),
    "emergency_luminaire_lens": ((0.92, 0.90, 0.85), 0.08, 0.05, 1.45, 0.0, 1.0),
    "emergency_luminaire_battery": ((0.55, 0.52, 0.48), 0.50, 0.30, 1.45, 0.0, 1.0),

    # --- Automation ---
    "automation_controller_case": ((0.28, 0.30, 0.28), 0.55, 0.35, 1.45, 0.0, 1.0),
    "automation_controller_display": ((0.05, 0.10, 0.08), 0.85, 0.10, 1.45, 0.0, 1.0),
    "automation_controller_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "automation_controller_terminal": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "sensor_housing_case": ((0.80, 0.78, 0.74), 0.50, 0.05, 1.45, 0.0, 1.0),
    "sensor_housing_lens": ((0.85, 0.92, 0.95), 0.08, 0.10, 1.45, 0.0, 1.0),
    "sensor_housing_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "smart_switch_plate": ((0.92, 0.90, 0.85), 0.60, 0.05, 1.45, 0.0, 1.0),
    "smart_switch_surface": ((0.22, 0.24, 0.22), 0.55, 0.25, 1.45, 0.0, 1.0),
    "smart_switch_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "automation_panel_case": ((0.78, 0.76, 0.72), 0.55, 0.10, 1.45, 0.0, 1.0),
    "automation_panel_door": ((0.72, 0.70, 0.66), 0.45, 0.15, 1.45, 0.0, 1.0),
    "automation_panel_terminal": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "automation_panel_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "control_equipment_case": ((0.28, 0.30, 0.28), 0.55, 0.35, 1.45, 0.0, 1.0),
    "control_equipment_terminal": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),
    "control_equipment_led": ((0.12, 0.42, 0.18), 0.10, 0.00, 1.45, 0.0, 1.0),
    "mounting_hardware_clip": ((0.82, 0.80, 0.76), 0.30, 0.75, 1.45, 0.0, 1.0),
    "mounting_hardware_tab": ((0.78, 0.76, 0.72), 0.35, 0.70, 1.45, 0.0, 1.0),

    # --- MEP ---
    "hvac_duct_body": ((0.85, 0.82, 0.78), 0.30, 0.75, 1.45, 0.0, 1.0),
    "hvac_duct_flange": ((0.78, 0.76, 0.72), 0.25, 0.85, 1.45, 0.0, 1.0),
    "duct_elbow": ((0.85, 0.82, 0.78), 0.30, 0.75, 1.45, 0.0, 1.0),
    "duct_flange": ((0.78, 0.76, 0.72), 0.25, 0.85, 1.45, 0.0, 1.0),
    "ventilation_frame": ((0.78, 0.76, 0.72), 0.30, 0.75, 1.45, 0.0, 1.0),
    "ventilation_blade": ((0.72, 0.70, 0.66), 0.35, 0.70, 1.45, 0.0, 1.0),
    "water_pipe": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "water_coupling": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "pipe_bend": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "pipe_valve_body": ((0.85, 0.80, 0.68), 0.20, 0.85, 1.45, 0.0, 1.0),
    "pipe_valve_handle": ((0.55, 0.52, 0.48), 0.25, 0.85, 1.45, 0.0, 1.0),
    "pipe_valve_flange": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "pump_housing": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "pump_motor": ((0.22, 0.24, 0.22), 0.55, 0.40, 1.45, 0.0, 1.0),
    "pump_flange": ((0.85, 0.80, 0.68), 0.25, 0.85, 1.45, 0.0, 1.0),
    "support_strap": ((0.82, 0.80, 0.76), 0.30, 0.75, 1.45, 0.0, 1.0),
    "support_bolt": ((0.85, 0.80, 0.68), 0.20, 0.95, 1.45, 0.0, 1.0),

    # --- Building (shared) ---
    "glass": ((0.16, 0.23, 0.28), 0.08, 0.00, 1.52, 0.0, 0.88),
    "plaster": ((0.90, 0.87, 0.83), 0.94, 0.00, 1.45, 0.0, 1.0),
    "concrete": ((0.78, 0.75, 0.70), 0.92, 0.00, 1.45, 0.0, 1.0),
    "asphalt": ((0.28, 0.30, 0.28), 0.96, 0.00, 1.45, 0.0, 1.0),
    "metal_galvanised": ((0.82, 0.80, 0.76), 0.30, 0.75, 1.45, 0.0, 1.0),
    "rubber": ((0.08, 0.08, 0.08), 0.90, 0.00, 1.45, 0.0, 1.0),
}


def get_material(name: str) -> bpy.types.Material:
    """Return (creating if needed) a principled-BSDF material from the library."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    if name not in MATERIAL_LIBRARY:
        raise KeyError(f"Unknown material '{name}'")
    color, roughness, metallic, ior, transmission, alpha = MATERIAL_LIBRARY[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        raise RuntimeError(f"Material {name} lacks Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, alpha)
    if "Roughness" in bsdf.inputs:
        bsdf.inputs["Roughness"].default_value = roughness
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Transmission" in bsdf.inputs:
        bsdf.inputs["Transmission"].default_value = transmission
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if transmission > 0:
        mat.blend_method = "BLEND"
        mat.shadow_method = "CLIP"
    return mat


def apply_material(obj: bpy.types.Object, name: str) -> None:
    """Assign library material ``name`` to object ``obj`` (replacing all slots)."""
    mat = get_material(name)
    obj.data.materials.clear()
    obj.data.materials.append(mat)


if __name__ == "__main__":  # pragma: no cover
    print(f"{len(MATERIAL_LIBRARY)} materials registered")
