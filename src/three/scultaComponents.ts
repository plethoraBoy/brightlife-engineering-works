"use client";

import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";

/*
 * Sculta-engineered component library.
 * All geometry is authored in sculta/components/*.sculta (Sculta-Pipe,
 * pure-Rust geometry engine) and exported to watertight GLB via
 * `npx -y sculta-3d eval --strict --out <name>.glb <name>.sculta`.
 * Units: millimetres in Sculta; scaled by 0.001 to metres on import so they
 * sit correctly on the 16 m x 11 m building grid.
 *
 * Illustrative engineering components — not manufacturer-exact models.
 */

const SCALE = 0.001; // mm -> m

interface ScultaComponent {
  name: string;
  category: string;
  systemId: "electrical" | "security" | "network" | "fire" | "automation" | "mep";
  dimensions: [number, number, number]; // metres
  glbPath: string;
}

/*
 * Component registry: name -> GLB path + dimensions (metres).
 * Dimensions match the Sculta source definitions (converted mm -> m).
 */
export const SCULTA_COMPONENTS: Record<string, ScultaComponent> = {
  // ELECTRICAL
  distribution_board: {
    name: "Distribution board",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [0.4, 0.5, 0.16],
    glbPath: "/3d/sculta/electrical/distribution_board.glb",
  },
  switchgear: {
    name: "Switchgear enclosure",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [0.6, 0.8, 0.25],
    glbPath: "/3d/sculta/electrical/switchgear.glb",
  },
  circuit_breaker: {
    name: "Circuit breaker (MCB)",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [0.018, 0.085, 0.062],
    glbPath: "/3d/sculta/electrical/circuit_breaker.glb",
  },
  junction_box: {
    name: "Junction box",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [0.21, 0.16, 0.1],
    glbPath: "/3d/sculta/electrical/junction_box.glb",
  },
  cable_tray: {
    name: "Cable tray",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [1.0, 0.1, 0.056],
    glbPath: "/3d/sculta/electrical/cable_tray.glb",
  },
  conduit_fitting: {
    name: "Conduit elbow",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [0.07, 0.07, 0.044],
    glbPath: "/3d/sculta/electrical/conduit_fitting.glb",
  },
  mounting_bracket: {
    name: "Mounting bracket",
    category: "Electrical",
    systemId: "electrical",
    dimensions: [0.05, 0.05, 0.025],
    glbPath: "/3d/sculta/electrical/mounting_bracket.glb",
  },

  // SECURITY
  dome_camera: {
    name: "Dome camera",
    category: "Security",
    systemId: "security",
    dimensions: [0.09, 0.044, 0.054],
    glbPath: "/3d/sculta/security/dome_camera.glb",
  },
  bullet_camera: {
    name: "Bullet camera",
    category: "Security",
    systemId: "security",
    dimensions: [0.09, 0.14, 0.03],
    glbPath: "/3d/sculta/security/bullet_camera.glb",
  },
  camera_bracket: {
    name: "Camera bracket",
    category: "Security",
    systemId: "security",
    dimensions: [0.12, 0.08, 0.04],
    glbPath: "/3d/sculta/security/camera_bracket.glb",
  },
  access_reader: {
    name: "Access control reader",
    category: "Security",
    systemId: "security",
    dimensions: [0.08, 0.12, 0.022],
    glbPath: "/3d/sculta/security/access_reader.glb",
  },
  door_controller: {
    name: "Door controller",
    category: "Security",
    systemId: "security",
    dimensions: [0.16, 0.11, 0.035],
    glbPath: "/3d/sculta/security/door_controller.glb",
  },
  security_enclosure: {
    name: "Security enclosure",
    category: "Security",
    systemId: "security",
    dimensions: [0.31, 0.26, 0.1],
    glbPath: "/3d/sculta/security/security_enclosure.glb",
  },

  // NETWORK
  server_cabinet: {
    name: "Server cabinet (42U)",
    category: "Network",
    systemId: "network",
    dimensions: [0.6, 2.01, 1.0],
    glbPath: "/3d/sculta/network/server_cabinet.glb",
  },
  network_rack: {
    name: "Network rack (open frame)",
    category: "Network",
    systemId: "network",
    dimensions: [0.6, 2.01, 0.6],
    glbPath: "/3d/sculta/network/network_rack.glb",
  },
  ethernet_switch: {
    name: "Ethernet switch (24-port)",
    category: "Network",
    systemId: "network",
    dimensions: [0.44, 0.044, 0.286],
    glbPath: "/3d/sculta/network/ethernet_switch.glb",
  },
  patch_panel: {
    name: "Patch panel (24-port)",
    category: "Network",
    systemId: "network",
    dimensions: [0.483, 0.044, 0.15],
    glbPath: "/3d/sculta/network/patch_panel.glb",
  },
  fibre_distribution: {
    name: "Fibre distribution enclosure",
    category: "Network",
    systemId: "network",
    dimensions: [0.31, 0.31, 0.1],
    glbPath: "/3d/sculta/network/fibre_distribution.glb",
  },
  cable_manager: {
    name: "Cable manager (1U)",
    category: "Network",
    systemId: "network",
    dimensions: [0.44, 0.044, 0.08],
    glbPath: "/3d/sculta/network/cable_manager.glb",
  },
  structured_route: {
    name: "Structured cable route",
    category: "Network",
    systemId: "network",
    dimensions: [0.008, 0.4, 0.016],
    glbPath: "/3d/sculta/network/structured_route.glb",
  },

  // FIRE
  smoke_detector: {
    name: "Smoke detector",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.09, 0.048, 0.054],
    glbPath: "/3d/sculta/fire/smoke_detector.glb",
  },
  heat_detector: {
    name: "Heat detector",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.07, 0.028, 0.038],
    glbPath: "/3d/sculta/fire/heat_detector.glb",
  },
  manual_call_point: {
    name: "Manual call point",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.09, 0.12, 0.027],
    glbPath: "/3d/sculta/fire/manual_call_point.glb",
  },
  alarm_sounder: {
    name: "Alarm sounder",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.13, 0.06, 0.04],
    glbPath: "/3d/sculta/fire/alarm_sounder.glb",
  },
  fire_panel: {
    name: "Fire alarm control panel",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.4, 0.5, 0.16],
    glbPath: "/3d/sculta/fire/fire_panel.glb",
  },
  sprinkler_head: {
    name: "Sprinkler head (pendent)",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.032, 0.032, 0.03],
    glbPath: "/3d/sculta/fire/sprinkler_head.glb",
  },
  sprinkler_pipe: {
    name: "Sprinkler pipe run",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.036, 0.4, 0.036],
    glbPath: "/3d/sculta/fire/sprinkler_pipe.glb",
  },
  emergency_luminaire: {
    name: "Emergency luminaire",
    category: "Fire safety",
    systemId: "fire",
    dimensions: [0.3, 0.12, 0.064],
    glbPath: "/3d/sculta/fire/emergency_luminaire.glb",
  },

  // AUTOMATION
  automation_controller: {
    name: "Automation controller",
    category: "Automation",
    systemId: "automation",
    dimensions: [0.1, 0.09, 0.066],
    glbPath: "/3d/sculta/automation/controller.glb",
  },
  sensor_housing: {
    name: "Sensor housing",
    category: "Automation",
    systemId: "automation",
    dimensions: [0.06, 0.06, 0.03],
    glbPath: "/3d/sculta/automation/sensor_housing.glb",
  },
  smart_switch: {
    name: "Smart switch",
    category: "Automation",
    systemId: "automation",
    dimensions: [0.086, 0.086, 0.014],
    glbPath: "/3d/sculta/automation/smart_switch.glb",
  },
  automation_panel: {
    name: "Automation panel",
    category: "Automation",
    systemId: "automation",
    dimensions: [0.3, 0.4, 0.138],
    glbPath: "/3d/sculta/automation/panel.glb",
  },
  control_equipment: {
    name: "Control equipment (relay)",
    category: "Automation",
    systemId: "automation",
    dimensions: [0.07, 0.09, 0.041],
    glbPath: "/3d/sculta/automation/control_equipment.glb",
  },
  mounting_hardware: {
    name: "Mounting hardware (DIN clip)",
    category: "Automation",
    systemId: "automation",
    dimensions: [0.018, 0.035, 0.017],
    glbPath: "/3d/sculta/automation/mounting_hardware.glb",
  },

  // MEP
  hvac_duct: {
    name: "HVAC duct",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.4, 0.2, 1.012],
    glbPath: "/3d/sculta/mep/hvac_duct.glb",
  },
  duct_fitting: {
    name: "Duct elbow",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.4, 0.2, 0.312],
    glbPath: "/3d/sculta/mep/duct_fitting.glb",
  },
  ventilation_component: {
    name: "Ventilation grille",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.3, 0.2, 0.044],
    glbPath: "/3d/sculta/mep/ventilation_component.glb",
  },
  water_pipe: {
    name: "Water pipe run",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.038, 0.4, 0.038],
    glbPath: "/3d/sculta/mep/water_pipe.glb",
  },
  pipe_bend: {
    name: "Pipe elbow",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.12, 0.12, 0.044],
    glbPath: "/3d/sculta/mep/pipe_bend.glb",
  },
  pipe_valve: {
    name: "Ball valve",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.04, 0.04, 0.04],
    glbPath: "/3d/sculta/mep/pipe_valve.glb",
  },
  pump: {
    name: "Circulator pump",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.126, 0.198, 0.132],
    glbPath: "/3d/sculta/mep/pump.glb",
  },
  mechanical_support: {
    name: "Mechanical support strap",
    category: "MEP",
    systemId: "mep",
    dimensions: [0.1, 0.03, 0.012],
    glbPath: "/3d/sculta/mep/mechanical_support.glb",
  },
};

/*
 * Loads a Sculta component GLB, scales mm->m, applies shadow flags,
 * and returns a reusable THREE.Group.
 */
export function useScultaComponent(key: string, shadows: boolean) {
  const comp = SCULTA_COMPONENTS[key];
  if (!comp) throw new Error(`Unknown Sculta component: ${key}`);

  const gltf = useLoader(GLTFLoader, comp.glbPath);

  const model = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.scale.setScalar(SCALE);
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = shadows;
      obj.receiveShadow = shadows;
    });
    return root;
  }, [gltf, shadows]);

  return { model, comp };
}
