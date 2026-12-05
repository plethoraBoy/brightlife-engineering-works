export type SystemId =
  | "electrical"
  | "security"
  | "network"
  | "fire"
  | "automation"
  | "mep";

export interface SystemDef {
  id: SystemId;
  index: string;
  name: string;
  short: string;
  tagline: string;
  summary: string;
  /** The verified services this discipline covers. */
  deliverables: string[];
  /** Equipment shown in the 3D model / specimen. */
  components: string[];
  /** Colour used in the model and interface. */
  color: string;
  /** Where the system lives in the building model. */
  floor: string;
  focus: [number, number, number];
  camera: [number, number, number];
  specimen: string;
}

export const systems: SystemDef[] = [
  {
    id: "electrical",
    index: "01",
    name: "Electrical",
    short: "Electrical",
    tagline: "Power, distributed with intent.",
    summary:
      "The supply that every other system depends on. Wiring, protection, distribution and backup power planned as one circuit — sized, labelled and safe to work on.",
    deliverables: [
      "Total wiring",
      "Distribution boards",
      "Switchgear & protection",
      "Lighting systems",
      "Power distribution",
      "Inverter & backup",
    ],
    components: [
      "Main switchgear",
      "Busbar riser",
      "Floor distribution board",
      "Final circuit conduits",
      "Inverter bank",
      "Linear luminaires",
    ],
    color: "#B37B2E",
    floor: "Ground plant room / riser",
    focus: [-4.3, 2.2, -2.6],
    camera: [-13, 7.5, 9],
    specimen: "Distribution board",
  },
  {
    id: "security",
    index: "02",
    name: "Security & Surveillance",
    short: "Security",
    tagline: "A clear view of every threshold.",
    summary:
      "Camera coverage, credentialed access and entry verification designed together, so the site is watched, controlled and accountable from the gate to the server room.",
    deliverables: [
      "CCTV & surveillance",
      "Access control",
      "Biometric & attendance",
      "Smart locks",
      "Video door phones",
    ],
    components: [
      "Dome & bullet cameras",
      "Network video recorder",
      "Access-controlled door",
      "Biometric reader",
      "Video door station",
      "Coverage zones",
    ],
    color: "#3E6E63",
    floor: "Lobby / security room",
    focus: [3.2, 2.1, -2.8],
    camera: [9, 6.5, 10],
    specimen: "Surveillance camera",
  },
  {
    id: "network",
    index: "03",
    name: "Network Infrastructure",
    short: "Network",
    tagline: "The cabling no one sees, carrying everything.",
    summary:
      "The structured layer beneath reliable connectivity: data outlets, fibre and copper routes, equipment racks, voice systems and the hardware that keeps them running.",
    deliverables: [
      "Structured cabling",
      "Networking",
      "EPABX",
      "IT products",
    ],
    components: [
      "19-inch equipment rack",
      "Patch panels",
      "Access switches",
      "Router & firewall",
      "Cable tray route",
      "Data outlets",
    ],
    color: "#44618C",
    floor: "Ground comms room / riser",
    focus: [5.4, 1.7, -2.9],
    camera: [11, 5.5, 8.5],
    specimen: "Network rack",
  },
  {
    id: "fire",
    index: "04",
    name: "Fire & Safety",
    short: "Fire & safety",
    tagline: "Detection, warning and response in one chain.",
    summary:
      "Smoke detection, alarm, emergency lighting, fire fighting and voice announcement coordinated as a single response — not separate devices on separate drawings.",
    deliverables: [
      "Fire alarm systems",
      "Fire fighting systems",
      "Emergency lighting",
      "Public announcement",
    ],
    components: [
      "Fire alarm panel",
      "Smoke detectors",
      "Sprinkler branch",
      "Alarm sounder",
      "Manual call point",
      "Emergency luminaire",
    ],
    color: "#A24B36",
    floor: "Every ceiling / lobby panel",
    focus: [0, 8.4, 1.2],
    camera: [12, 12, 13],
    specimen: "Sprinkler assembly",
  },
  {
    id: "automation",
    index: "05",
    name: "Smart Automation",
    short: "Automation",
    tagline: "A building that responds.",
    summary:
      "Control layers for homes, hotels and workplaces. Lighting, access and environment brought into one responsive system that is simple to operate and simple to change.",
    deliverables: [
      "Home automation",
      "Hotel automation",
      "Smart lighting",
      "Access automation",
      "Connected environments",
    ],
    components: [
      "Control processor",
      "Touch panel",
      "Smart lighting relay",
      "Scene keypad",
      "Presence sensor",
      "Automated shading",
    ],
    color: "#6E5B7E",
    floor: "Lobby / guest floors",
    focus: [1.2, 4.4, 3.8],
    camera: [8, 7, 14],
    specimen: "Control panel",
  },
  {
    id: "mep",
    index: "06",
    name: "MEP Engineering",
    short: "MEP",
    tagline: "The lungs, veins and services of the building.",
    summary:
      "Mechanical, electrical and plumbing infrastructure coordinated with the architecture — air, water, drainage and cooling routed without compromise.",
    deliverables: [
      "MEP engineering",
      "AC installation",
      "Ventilation & ductwork",
      "Plumbing services",
      "Preventive maintenance",
    ],
    components: [
      "Rooftop AHU",
      "Supply duct",
      "Chilled-water riser",
      "Fan coil unit",
      "Plumbing stack",
      "Water tank",
    ],
    color: "#5D6B74",
    floor: "Rooftop plant / service shafts",
    focus: [0, 12.4, 0.4],
    camera: [15, 15, 17],
    specimen: "Air handling unit",
  },
];

export const systemById = (id: SystemId) => systems.find((system) => system.id === id) ?? systems[0];

/* ---------------------------- Story scenes ---------------------------- */

export const scenes = [
  {
    id: "arrival",
    label: "Arrival",
    title: "The building as it is handed over.",
    copy: "Concrete, glass and steel. From the street, the systems inside are invisible — which is exactly how good engineering should look.",
    meta: "Exterior / complete envelope",
  },
  {
    id: "envelope",
    label: "Envelope",
    title: "The skin becomes a section.",
    copy: "The facade opens to show the floor plates, the circulation core and the service voids where the real architecture of the building lives.",
    meta: "Facade / transparency",
  },
  {
    id: "structure",
    label: "Inside",
    title: "Enter the structure.",
    copy: "Past the envelope, every ceiling is a route, every wall conceals a circuit, and every floor is connected to the one below.",
    meta: "Interior / circulation",
  },
  {
    id: "floors",
    label: "Floors",
    title: "Each level carries its own systems.",
    copy: "Risers climb the building. Distribution boards, cable trays, sprinkler branches and ductwork are laid out floor by floor, coordinated with the structure.",
    meta: "Levels 01–05 / services",
  },
  {
    id: "installations",
    label: "Installations",
    title: "The details that do the work.",
    copy: "Cameras, detectors, readers and control points are placed where the building needs them — purposeful, serviceable and considered.",
    meta: "Components / placement",
  },
  {
    id: "return",
    label: "Complete",
    title: "One building. One coordinated system.",
    copy: "Electrical, security, network, fire, automation and MEP delivered as one environment — surveyed, installed, commissioned and maintained by one team.",
    meta: "Return / complete view",
  },
] as const;

/* ------------------------------- Business ------------------------------ */

export const capabilities = [
  "Electrical works",
  "CCTV & surveillance",
  "Access control",
  "Biometric systems",
  "Structured cabling",
  "Networking",
  "EPABX",
  "Home automation",
  "Hotel automation",
  "Fire alarm systems",
  "Fire fighting systems",
  "MEP engineering",
  "Smart locks",
  "Video door phones",
  "Public announcement",
  "IT products",
  "Inverters & backup",
  "AC installation",
];

export const process = [
  {
    number: "01",
    title: "Survey",
    copy: "We walk the site, understand the constraints and work out what really needs to happen.",
  },
  {
    number: "02",
    title: "Specify",
    copy: "Equipment and routes chosen for the building in front of us — not a generic catalogue.",
  },
  {
    number: "03",
    title: "Install",
    copy: "Clean execution, full commissioning and a handover you can actually understand.",
  },
  {
    number: "04",
    title: "Maintain",
    copy: "Servicing, diagnostics and upgrades that keep the whole system doing its job.",
  },
];

export const faqs = [
  {
    question: "What do you actually install?",
    answer:
      "Electrical works, CCTV and surveillance, access control, biometrics, networking and EPABX, home and hotel automation, fire alarm and fire fighting, public address, MEP, smart locks, video door phones and IT products. We can take a whole site or a single system.",
    needsApproval: false,
  },
  {
    question: "Do you work on existing sites?",
    answer:
      "Yes. Most of our work is retrofits and upgrades in live homes, hotels and offices. We survey first, plan the least disruptive route, then install and commission around your schedule.",
    needsApproval: true,
  },
  {
    question: "Do you provide onsite support?",
    answer:
      "We do. Onsite diagnostics, servicing and system upgrades are part of the work — not an afterthought once the invoice is paid.",
    needsApproval: true,
  },
  {
    question: "Can one team handle the whole project?",
    answer:
      "That is the idea. Electrical, security, network, fire and automation are planned together so the parts talk to each other and there is one number to call when something needs attention.",
    needsApproval: true,
  },
  {
    question: "How do I get a quote?",
    answer:
      "Send a note through the contact page or call us directly. Tell us what you are trying to solve and we will put together a scoped proposal after understanding the site.",
    needsApproval: true,
  },
];

export const serviceAreas = [
  "Kolathur",
  "Perangalathur",
  "New Washermenpet",
  "Tondiarpet",
  "Ambattur",
  "Royapuram",
  "MKB Nagar",
];

export const social = {
  platform: "Instagram",
  handle: "@brightlife_engineering_works",
  url: "https://www.instagram.com/brightlife_engineering_works/",
  tagline: "Safe Power. Brighter Tomorrow.",
};

/* --------------------- Supplied social proof (editable) -------------------- */
/* Supplied by the business. Update here only when the live values change. */

export const socialStats = {
  followers: 251,
  rating: 4.8,
  reviews: 18,
  areas: 7,
};

/* ------------------------- Five system chapters -------------------------- */

export interface DisciplineDef {
  code: "SEC" | "NET" | "AUT" | "SAF" | "MEP";
  index: string;
  name: string;
  /** Specimen this chapter opens in the laboratory. */
  systemId: SystemId;
  services: string[];
  /** Catalogue entries whose scope is confirmed on enquiry. */
  catalogueNote?: string;
}

export const disciplines: DisciplineDef[] = [
  {
    code: "SEC",
    index: "01",
    name: "Security & Surveillance",
    systemId: "security",
    services: ["CCTV Systems", "Access Control", "Biometric & Attendance", "Smart Locks"],
  },
  {
    code: "NET",
    index: "02",
    name: "Network Infrastructure",
    systemId: "network",
    services: ["Structured Cabling", "EPABX", "Networking", "Data Centers", "IT Products"],
    catalogueNote: "Data Centers is a catalogue entry — scope is confirmed on enquiry.",
  },
  {
    code: "AUT",
    index: "03",
    name: "Smart Automation",
    systemId: "automation",
    services: ["Home Automation", "Hotel Management", "Industrial IoT", "Hotel Automation"],
    catalogueNote: "Industrial IoT is a catalogue entry — scope is confirmed on enquiry.",
  },
  {
    code: "SAF",
    index: "04",
    name: "Safety Solutions",
    systemId: "fire",
    services: ["Fire Alarm", "Fire Fighting", "Emergency Lighting", "Public Announcement"],
  },
  {
    code: "MEP",
    index: "05",
    name: "Engineering Solutions",
    systemId: "mep",
    services: ["MEP Services", "Video Door Phone", "Electrical Works"],
  },
];

/* --------------------------- 14-service catalogue ------------------------ */

export interface ServiceDef {
  index: string;
  area: string;
  name: string;
  discipline: DisciplineDef["code"];
  systemId: SystemId;
  description: string;
  application: string;
  components: string[];
}

export const serviceCatalogue: ServiceDef[] = [
  { index: "01", area: "Surveillance", name: "CCTV Systems", discipline: "SEC", systemId: "security", description: "Camera coverage planned around the site, installed and maintained for a clear view of activity.", application: "Entrances, corridors, parking and perimeters", components: ["Dome & bullet cameras", "NVR", "PoE switches"] },
  { index: "02", area: "Communication", name: "EPABX", discipline: "NET", systemId: "network", description: "Telephone and intercom systems that connect rooms, desks and receptions to one exchange.", application: "Offices, hotels and institutions", components: ["EPABX / IP PBX", "IP phones", "Intercom stations"] },
  { index: "03", area: "Infrastructure", name: "Networking", discipline: "NET", systemId: "network", description: "Structured cabling, switches and wireless that carry voice, data and surveillance reliably.", application: "Server rooms, floors and workspaces", components: ["Patch panels", "Access switches", "Wi-Fi access points"] },
  { index: "04", area: "Engineering", name: "MEP", discipline: "MEP", systemId: "mep", description: "Mechanical, electrical and plumbing infrastructure coordinated with the architecture.", application: "Whole buildings and fit-outs", components: ["AHU & ductwork", "Plumbing stacks", "Water systems"] },
  { index: "05", area: "Access", name: "Smart Locks", discipline: "SEC", systemId: "security", description: "Electronic locking for doors that need credentials, audit trails and no keys.", application: "Hotel rooms, offices and homes", components: ["Electronic locks", "RFID readers", "Access panels"] },
  { index: "06", area: "Hardware", name: "IT Products", discipline: "NET", systemId: "network", description: "Computers, servers, network equipment and peripherals supplied and integrated.", application: "Workstations and equipment rooms", components: ["Servers", "Switches & routers", "Workstations"] },
  { index: "07", area: "Living", name: "Home Automation", discipline: "AUT", systemId: "automation", description: "Lighting, shading, access and environment control in one responsive home system.", application: "Homes and residences", components: ["Smart switches", "Touch panels", "Sensors & relays"] },
  { index: "08", area: "Detection", name: "Fire Alarm System", discipline: "SAF", systemId: "fire", description: "Smoke and heat detection wired to panels, sounders and notification devices.", application: "Corridors, lobbies and plant areas", components: ["Smoke detectors", "Alarm panel", "Sounders & strobes"] },
  { index: "09", area: "Response", name: "Fire Fighting System", discipline: "SAF", systemId: "fire", description: "Hydrants, hose reels, pumps and sprinkler pipework supplied from water storage to floor.", application: "Pump rooms and every floor landing", components: ["Fire pumps", "Hose reels", "Sprinkler branches"] },
  { index: "10", area: "Hospitality", name: "Hotel Automation", discipline: "AUT", systemId: "automation", description: "Guest-room control for lighting, curtains, access and service indication.", application: "Hotel rooms and suites", components: ["Room controllers", "Bedside switches", "Door locks"] },
  { index: "11", area: "Entry", name: "Video Door Phone", discipline: "MEP", systemId: "mep", description: "See and speak to a visitor at the door before deciding to open it.", application: "Building entrances and flats", components: ["Outdoor panels", "Indoor monitors", "Electric locks"] },
  { index: "12", area: "Identity", name: "Biometric & Attendance", discipline: "SEC", systemId: "security", description: "Fingerprint and face terminals for access and attendance at staff entry points.", application: "Staff entrances and time offices", components: ["Fingerprint terminals", "Face terminals", "Attendance units"] },
  { index: "13", area: "Perimeter", name: "Access Control", discipline: "SEC", systemId: "security", description: "Credentialed entry — readers, controllers and locks working as one door system.", application: "Gates, lobbies and restricted rooms", components: ["Card readers", "Controllers", "Electromagnetic locks"] },
  { index: "14", area: "Audio", name: "Public Announcement", discipline: "SAF", systemId: "fire", description: "Speakers, amplifiers and microphones zoned for everyday paging and emergencies.", application: "Lobbies, floors and outdoor areas", components: ["Ceiling speakers", "Amplifiers", "PA panels"] },
];

/* ------------------------------ Electrical works ------------------------- */

export const electricalWorks = [
  { index: "01", title: "Total wiring", copy: "Complete residential and commercial wiring, from first fix to final connection and testing.", systemId: "electrical" as SystemId },
  { index: "02", title: "CCTV security", copy: "Camera coverage planned around the site, installed and maintained for a clear view of activity.", systemId: "security" as SystemId },
  { index: "03", title: "AC installation", copy: "Cooling installed with the right power supply, cable routes and commissioning.", systemId: "mep" as SystemId },
  { index: "04", title: "Inverter & backup", copy: "Inverters and backup power sized to the load so the circuits that matter stay live.", systemId: "electrical" as SystemId },
  { index: "05", title: "Distribution boards", copy: "Distribution and protection laid out cleanly, labelled and safe to work on.", systemId: "electrical" as SystemId },
  { index: "06", title: "Maintenance & upgrades", copy: "Diagnostics, servicing and upgrades for existing systems — not just new installations.", systemId: "electrical" as SystemId },
];

/* --------------------------- Connection tracing -------------------------- */
/* Conceptual system paths shown in the 3D model — illustrative, not as-built. */

export const connections: { id: string; title: string; systemId: SystemId; steps: string[] }[] = [
  { id: "cctv", title: "CCTV connection", systemId: "security", steps: ["Camera", "Network cable", "PoE switch", "Network rack", "NVR", "Monitoring display"] },
  { id: "power", title: "Electrical distribution", systemId: "electrical", steps: ["Main supply", "Distribution board", "Sub-board / riser", "Circuit protection", "Connected loads"] },
  { id: "fire", title: "Fire alarm", systemId: "fire", steps: ["Smoke detector", "Fire alarm panel", "Sounders & strobes", "Emergency lighting"] },
  { id: "access", title: "Access control", systemId: "security", steps: ["Reader / biometric", "Access controller", "Electronic lock", "Secured door"] },
  { id: "network", title: "Network topology", systemId: "network", steps: ["Fibre / uplink", "Core switch & rack", "Patch panel", "Floor outlet", "Room device"] },
  { id: "automation", title: "Automation", systemId: "automation", steps: ["Sensor / switch", "Automation controller", "Relay module", "Lighting & shading"] },
  { id: "mep", title: "HVAC & water", systemId: "mep", steps: ["Rooftop plant & tanks", "Risers & ductwork", "Fan-coil / fixtures", "Room"] },
];

/* ------------------------------ Guided tour ------------------------------ */

export interface TourStep {
  title: string;
  copy: string;
  systemId: SystemId | null;
  floor: number | null;
  mode: "complete" | "xray" | "underground" | "exploded";
  camera: [number, number, number];
  target: [number, number, number];
}

export const tourSteps: TourStep[] = [
  { title: "The building from the street", copy: "Start outside. This is an illustrative engineering model — every system inside it is one we design, install and maintain.", systemId: null, floor: null, mode: "complete", camera: [26, 17, 33], target: [0, 8.6, 0] },
  { title: "Power arrives", copy: "Supply enters at the ground-floor plant and distribution room, then climbs the riser to every floor board.", systemId: "electrical", floor: 0, mode: "complete", camera: [-13, 7.5, 9], target: [-4.3, 2.2, -2.6] },
  { title: "Watched from the gate", copy: "Cameras at the entrance and lobby feed the security room — coverage planned door by door, not bolted on.", systemId: "security", floor: 0, mode: "complete", camera: [9, 6.5, 10], target: [3.2, 2.1, -2.8] },
  { title: "The network room", copy: "Racks, patch panels and switches carry surveillance, voice and data over the same structured routes.", systemId: "network", floor: 0, mode: "complete", camera: [11, 5.5, 8.5], target: [5.4, 1.7, -2.9] },
  { title: "Inside the floors", copy: "Remove the envelope: ceilings carry trays, ducts and sprinkler branches above every room.", systemId: null, floor: 2, mode: "xray", camera: [13, 15.5, 15], target: [0, 8.8, 0] },
  { title: "A smart room", copy: "Sensors, switches and controllers tie lighting, shading and access into one responsive room.", systemId: "automation", floor: 1, mode: "complete", camera: [8, 7, 14], target: [1.2, 4.4, 3.8] },
  { title: "Fire safety, end to end", copy: "Detection on every ceiling, alarm panels at the lobbies, and water pipework from the pump room to each landing.", systemId: "fire", floor: 2, mode: "complete", camera: [12, 12, 13], target: [0, 8.4, 1.2] },
  { title: "Underground", copy: "Below the slab: foundations, underground conduits, water storage, pumps and earthing — the services everything above depends on.", systemId: "mep", floor: null, mode: "underground", camera: [18, 3.5, 20], target: [0, -1.4, 0] },
  { title: "The roof plant", copy: "Air handling, chilled-water plant, tanks and lift overrun — the mechanical heart, coordinated with the electrical riser below.", systemId: "mep", floor: 6, mode: "complete", camera: [15, 15, 17], target: [0, 12.4, 0.4] },
  { title: "The whole building, taken apart", copy: "Exploded, every layer separates in alignment — structure, floors and services, ready to be put back as one accountable handover.", systemId: null, floor: null, mode: "exploded", camera: [46, 30, 58], target: [0, 13, 0] },
];

/* --------------------------------- Rooms --------------------------------- */

export interface RoomDef {
  id: string;
  name: string;
  floor: number;
  systemId: SystemId | null;
  camera: [number, number, number];
  target: [number, number, number];
}

export const rooms: RoomDef[] = [
  { id: "reception", name: "Reception & access", floor: 0, systemId: "security", camera: [10, 5, 13], target: [1, 1.8, 3] },
  { id: "electrical-room", name: "Electrical room", floor: 0, systemId: "electrical", camera: [-13, 6, 9], target: [-4.3, 1.8, -2.6] },
  { id: "network-room", name: "Network / server room", floor: 0, systemId: "network", camera: [11, 5, 9], target: [5.4, 1.6, -2.9] },
  { id: "security-room", name: "Security monitoring", floor: 0, systemId: "security", camera: [9, 6, 10], target: [3.2, 2, -2.8] },
  { id: "office", name: "Office floor", floor: 2, systemId: "network", camera: [14, 11, 16], target: [0, 8, 0] },
  { id: "smart-room", name: "Smart / hotel room", floor: 1, systemId: "automation", camera: [8, 6.5, 13], target: [1.2, 4.2, 3.8] },
  { id: "roof", name: "Roof plant", floor: 6, systemId: "mep", camera: [15, 24, 17], target: [0, 19.6, 0] },
  { id: "basement", name: "Basement & foundations", floor: 0, systemId: "mep", camera: [18, 3.5, 20], target: [0, -1.4, 0] },
];

/* --------------------------- Component library --------------------------- */

export interface ComponentDef {
  name: string;
  category: string;
  systemId: SystemId;
  purpose: string;
  location: string;
  connections: string[];
}

export const componentLibrary: ComponentDef[] = [
  { name: "Distribution board", category: "Electrical", systemId: "electrical", purpose: "Distributes power to final circuits with individual protection.", location: "Electrical room & each floor", connections: ["Main supply", "MCB / RCCB ways", "Floor circuits"] },
  { name: "MCB / RCCB protection", category: "Electrical", systemId: "electrical", purpose: "Overload, short-circuit and earth-leakage protection per circuit.", location: "Inside distribution boards", connections: ["Busbar", "Final circuits"] },
  { name: "Inverter & battery backup", category: "Electrical", systemId: "electrical", purpose: "Keeps priority circuits live during supply interruption.", location: "Electrical room / utility area", connections: ["Distribution board", "Priority loads"] },
  { name: "Dome & bullet cameras", category: "Security", systemId: "security", purpose: "Fixed surveillance coverage at doors, corridors and parking.", location: "Ceilings, walls & perimeter", connections: ["PoE switch", "NVR"] },
  { name: "NVR & monitoring station", category: "Security", systemId: "security", purpose: "Records camera streams and presents them for review.", location: "Security room", connections: ["Cameras via network", "Monitors"] },
  { name: "Access & biometric readers", category: "Security", systemId: "security", purpose: "Verify credentials before unlocking a controlled door.", location: "Entrances & restricted doors", connections: ["Access controller", "Electronic lock"] },
  { name: "Network rack & patch panel", category: "Network", systemId: "network", purpose: "Terminates structured cabling and hosts switches and servers.", location: "Network / server room", connections: ["Fibre uplink", "Floor outlets"] },
  { name: "Switches & Wi-Fi access points", category: "Network", systemId: "network", purpose: "Connect wired outlets and wireless devices to the same network.", location: "Racks, ceilings & walls", connections: ["Patch panel", "Room devices"] },
  { name: "EPABX / IP phone system", category: "Network", systemId: "network", purpose: "Voice communication between rooms, desks and reception.", location: "Comms cabinet & desks", connections: ["Handsets", "Intercom stations"] },
  { name: "Smoke detector & alarm panel", category: "Fire safety", systemId: "fire", purpose: "Detect smoke and raise alarm to sounders, strobes and occupants.", location: "Every ceiling / lobby panel", connections: ["Notification devices", "Emergency lighting"] },
  { name: "Sprinklers, hydrants & pumps", category: "Fire safety", systemId: "fire", purpose: "Deliver water from tanks and pumps to the floor where it's needed.", location: "Pump room & each landing", connections: ["Fire water tank", "Hose reels"] },
  { name: "Ceiling speakers & PA amplifier", category: "Fire safety", systemId: "fire", purpose: "Zoned announcements for everyday paging and emergencies.", location: "Ceilings / PA rack", connections: ["Microphones", "Voice-alarm zones"] },
  { name: "Smart switches, sensors & controller", category: "Automation", systemId: "automation", purpose: "Automate lighting, shading and scenes from one controller.", location: "Rooms & automation cabinet", connections: ["Lighting relays", "Touch panels"] },
  { name: "AHU, ductwork & fan-coils", category: "MEP / HVAC", systemId: "mep", purpose: "Move conditioned air from roof plant to individual rooms.", location: "Roof plant & ceilings", connections: ["Diffusers", "Chilled-water risers"] },
  { name: "Water tanks, pumps & plumbing stacks", category: "MEP / Plumbing", systemId: "mep", purpose: "Store, pressurise and distribute water; drain waste safely.", location: "Roof, pump room & shafts", connections: ["Fixtures", "Drainage runs"] },
  { name: "Video door phone", category: "MEP / Entry", systemId: "mep", purpose: "See and speak to visitors at the entrance before opening.", location: "Entrance & indoor station", connections: ["Electric lock", "Indoor monitor"] },
];

/* -------------------------------- Principles ------------------------------ */

export const principles = [
  {
    index: "01",
    title: "One system",
    copy: "Security, networks and automation planned as one connected environment — not separate boxes that never speak.",
  },
  {
    index: "02",
    title: "Properly built",
    copy: "Careful specification and clean installation by people who understand the site and the people using it.",
  },
  {
    index: "03",
    title: "Still here",
    copy: "Maintenance, diagnostics and upgrades long after handover. That is the part that actually matters.",
  },
];

export const contact = {
  person: "MANAGER YOGARAJ",
  role: "Manager",
  phone: "+91 78454 16478",
  phoneHref: "tel:+917845416478",
  emails: ["brightlifeengineering@gmail.com"],
  address: [
    "5/3 Market Farm,",
    "Corporation Colony 2nd St,",
    "New Washermenpet, Tondiarpet,",
    "Chennai - 600 081.",
  ],
  mapSrc: "https://www.google.com/maps?q=New+Washermenpet,+Tondiarpet,+Chennai&output=embed",
};
