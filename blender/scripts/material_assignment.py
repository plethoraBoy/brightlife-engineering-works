"""Material assignment for imported Sculta components and building meshes.

Maps each imported object to a material from :mod:`material_library` based on
name heuristics. This is the bridge between Sculta geometry (which carries
no Blender materials) and the PBR material library.
"""

from __future__ import annotations

from pathlib import Path

import bpy

from material_library import apply_material, get_material

# Prefix -> material name mapping. Applied in order; first match wins.
MATERIAL_MAP: list[tuple[str, str]] = [
    # Electrical
    ("db_case", "db_case"),
    ("db_door", "db_door"),
    ("db_busbar", "db_busbar"),
    ("db_mcb", "db_mcb"),
    ("db_label", "db_label"),
    ("switchgear_case", "switchgear_case"),
    ("switchgear_plinth", "switchgear_plinth"),
    ("switchgear_door", "switchgear_door"),
    ("switchgear_handle", "switchgear_handle"),
    ("switchgear_louvre", "switchgear_louvre"),
    ("circuit_breaker_body", "circuit_breaker_body"),
    ("circuit_breaker_handle", "circuit_breaker_handle"),
    ("circuit_breaker_terminal", "circuit_breaker_terminal"),
    ("junction_box_case", "junction_box_case"),
    ("junction_box_lid", "junction_box_lid"),
    ("junction_box_gland", "junction_box_gland"),
    ("cable_tray_rail", "cable_tray_rail"),
    ("cable_tray_rung", "cable_tray_rung"),
    ("conduit_pipe", "conduit_pipe"),
    ("conduit_coupling", "conduit_coupling"),
    ("mounting_bracket", "mounting_bracket"),
    # Security
    ("dome_base", "dome_base"),
    ("dome_shell", "dome_shell"),
    ("dome_lens", "dome_lens"),
    ("bullet_body", "bullet_body"),
    ("bullet_shield", "bullet_shield"),
    ("bullet_lens", "bullet_lens"),
    ("bullet_arm", "bullet_arm"),
    ("camera_bracket", "camera_bracket"),
    ("camera_bracket_joint", "camera_bracket_joint"),
    ("access_reader_case", "access_reader_case"),
    ("access_reader_window", "access_reader_window"),
    ("access_reader_led", "access_reader_led"),
    ("door_controller_case", "door_controller_case"),
    ("door_controller_lid", "door_controller_lid"),
    ("door_controller_terminal", "door_controller_terminal"),
    ("security_enclosure_case", "security_enclosure_case"),
    ("security_enclosure_lid", "security_enclosure_lid"),
    # Network
    ("server_cabinet_frame", "server_cabinet_frame"),
    ("server_cabinet_door", "server_cabinet_door"),
    ("server_cabinet_side", "server_cabinet_side"),
    ("server_cabinet_rail", "server_cabinet_rail"),
    ("network_rack_frame", "network_rack_frame"),
    ("network_rack_rail", "network_rack_rail"),
    ("network_rack_shelf", "network_rack_shelf"),
    ("ethernet_switch_chassis", "ethernet_switch_chassis"),
    ("ethernet_switch_port", "ethernet_switch_port"),
    ("ethernet_switch_uplink", "ethernet_switch_uplink"),
    ("ethernet_switch_led", "ethernet_switch_led"),
    ("patch_panel_chassis", "patch_panel_chassis"),
    ("patch_panel_port", "patch_panel_port"),
    ("patch_panel_manager", "patch_panel_manager"),
    ("fibre_case", "fibre_case"),
    ("fibre_lid", "fibre_lid"),
    ("fibre_tray", "fibre_tray"),
    ("cable_manager_case", "cable_manager_case"),
    ("cable_manager_finger", "cable_manager_finger"),
    ("cable_manager_cover", "cable_manager_cover"),
    ("structured_route", "structured_route"),
    # Fire
    ("smoke_detector_base", "smoke_detector_base"),
    ("smoke_detector_chamber", "smoke_detector_chamber"),
    ("smoke_detector_led", "smoke_detector_led"),
    ("heat_detector_base", "heat_detector_base"),
    ("heat_detector_element", "heat_detector_element"),
    ("heat_detector_led", "heat_detector_led"),
    ("manual_call_point_case", "manual_call_point_case"),
    ("manual_call_point_glass", "manual_call_point_glass"),
    ("manual_call_point_button", "manual_call_point_button"),
    ("alarm_sounder_case", "alarm_sounder_case"),
    ("alarm_sounder_grille", "alarm_sounder_grille"),
    ("fire_panel_case", "fire_panel_case"),
    ("fire_panel_door", "fire_panel_door"),
    ("fire_panel_display", "fire_panel_display"),
    ("fire_panel_button", "fire_panel_button"),
    ("sprinkler_inlet", "sprinkler_inlet"),
    ("sprinkler_deflector", "sprinkler_deflector"),
    ("sprinkler_escutcheon", "sprinkler_escutcheon"),
    ("sprinkler_pipe", "sprinkler_pipe"),
    ("sprinkler_coupling", "sprinkler_coupling"),
    ("emergency_luminaire_case", "emergency_luminaire_case"),
    ("emergency_luminaire_lens", "emergency_luminaire_lens"),
    ("emergency_luminaire_battery", "emergency_luminaire_battery"),
    # Automation
    ("automation_controller_case", "automation_controller_case"),
    ("automation_controller_display", "automation_controller_display"),
    ("automation_controller_led", "automation_controller_led"),
    ("automation_controller_terminal", "automation_controller_terminal"),
    ("sensor_housing_case", "sensor_housing_case"),
    ("sensor_housing_lens", "sensor_housing_lens"),
    ("sensor_housing_led", "sensor_housing_led"),
    ("smart_switch_plate", "smart_switch_plate"),
    ("smart_switch_surface", "smart_switch_surface"),
    ("smart_switch_led", "smart_switch_led"),
    ("automation_panel_case", "automation_panel_case"),
    ("automation_panel_door", "automation_panel_door"),
    ("automation_panel_terminal", "automation_panel_terminal"),
    ("automation_panel_led", "automation_panel_led"),
    ("control_equipment_case", "control_equipment_case"),
    ("control_equipment_terminal", "control_equipment_terminal"),
    ("control_equipment_led", "control_equipment_led"),
    ("mounting_hardware_clip", "mounting_hardware_clip"),
    ("mounting_hardware_tab", "mounting_hardware_tab"),
    # MEP
    ("hvac_duct_body", "hvac_duct_body"),
    ("hvac_duct_flange", "hvac_duct_flange"),
    ("duct_elbow", "duct_elbow"),
    ("duct_flange", "duct_flange"),
    ("ventilation_frame", "ventilation_frame"),
    ("ventilation_blade", "ventilation_blade"),
    ("water_pipe", "water_pipe"),
    ("water_coupling", "water_coupling"),
    ("pipe_bend", "pipe_bend"),
    ("pipe_valve_body", "pipe_valve_body"),
    ("pipe_valve_handle", "pipe_valve_handle"),
    ("pipe_valve_flange", "pipe_valve_flange"),
    ("valve", "pipe_valve_body"),
    ("conduit_elbow", "conduit_pipe"),
    ("pump_housing", "pump_housing"),
    ("pump_motor", "pump_motor"),
    ("pump_flange", "pump_flange"),
    ("support_strap", "support_strap"),
    ("support_bolt", "support_bolt"),
    # Building shared
    ("glass", "glass"),
    ("plaster", "plaster"),
    ("concrete", "concrete"),
    ("asphalt", "asphalt"),
    ("metal_galvanised", "metal_galvanised"),
    ("rubber", "rubber"),
]

DEFAULT_MATERIAL = "plaster"


def material_for_object(obj: bpy.types.Object) -> str:
    """Return the library material name for object ``obj`` by name match."""
    low = obj.name.lower()
    for prefix, mat in MATERIAL_MAP:
        if low.startswith(prefix.lower()):
            return mat
    return DEFAULT_MATERIAL


def assign_materials(objects: list[bpy.types.Object] | None = None) -> dict[str, str]:
    """Assign PBR materials to the given objects (or all scene mesh objects).

    Returns a mapping of object name -> material name assigned.
    """
    if objects is None:
        objects = [o for o in bpy.data.objects if o.type == "MESH"]
    assigned: dict[str, str] = {}
    for obj in objects:
        name = material_for_object(obj)
        apply_material(obj, name)
        assigned[obj.name] = name
    return assigned


if __name__ == "__main__":  # pragma: no cover
    assigned = assign_materials()
    print(f"assigned materials to {len(assigned)} objects")

