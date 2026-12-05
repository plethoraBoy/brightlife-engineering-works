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
  },
  {
    question: "Do you work on existing sites?",
    answer:
      "Yes. Most of our work is retrofits and upgrades in live homes, hotels and offices. We survey first, plan the least disruptive route, then install and commission around your schedule.",
  },
  {
    question: "Do you provide onsite support?",
    answer:
      "We do. Onsite diagnostics, servicing and system upgrades are part of the work — not an afterthought once the invoice is paid.",
  },
  {
    question: "Can one team handle the whole project?",
    answer:
      "That is the idea. Electrical, security, network, fire and automation are planned together so the parts talk to each other and there is one number to call when something needs attention.",
  },
  {
    question: "How do I get a quote?",
    answer:
      "Send a note through the contact page or call us directly. Tell us what you are trying to solve and we will put together a scoped proposal after understanding the site.",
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
