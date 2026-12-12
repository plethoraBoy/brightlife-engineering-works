# Brightlife Engineering Works

Live site: https://brightlife-engineering-works.vercel.app

Marketing site rebuilt on **Next.js 16 (App Router)** with a new "OPS DECK"
visual system: brutalist structure, aurora-lit dark panels, HUD telemetry
motifs and pop-charge accents. This is a full rework — the previous dark
"SIGNAL" and paper "FIELD GUIDE" designs are gone.

## Stack

- Next.js 16 · React 19 · TypeScript (strict)
- framer-motion for motion
- react-icons for UI glyphs
- Firebase Firestore for the contact form

## Routes

| Route | Description |
| --- | --- |
| `/` | Operations hero with live feed monitor, capability ticker, remit, 14-system catalogue, protocol, brief and final channel |
| `/services` | System architecture map: five chapters with technical plates and a sticky index |
| `/contact` | Correspondence deck: dossier, map and enquiry console |

## Getting started

```bash
yarn install
yarn dev
```

The dev server runs on [http://localhost:5173](http://localhost:5173).

```bash
yarn build   # production build
yarn start   # serve the production build
yarn lint    # eslint
```

## Project structure

```
src/
  app/
    layout.tsx          root layout, fonts, metadata, global shell
    page.tsx            home
    globals.css         OPS DECK tokens + global utilities
    services/           systems route
    contact/            contact route
  components/
    Brand, SiteNav, SiteFooter, ScrollTools, Reveal
    deck/               home page sections
  lib/
    content.ts          single source of truth for site copy/data
    firebase.ts         Firebase app + Firestore instance
```

## Contact form

The form validates name, phone, email, project type, service, site location
and message (plus a honeypot field), then hands off to the visitor's email
app via a prefilled `mailto:` to brightlifeengineering@gmail.com. There is
no server backend in this repo; `src/lib/firebase.ts` is retained but unused
by the form because the project's Firestore API key currently returns
403 ACCESS_DENIED. Do not claim server delivery until a working backend is
configured.

## 3D / motion system

Routes: `/` (interactive building twin), `/electrical`, `/services`
(specimen laboratory), `/contact`. The home building is a Blender-authored
GLB (`public/3d/building_lod0/1/2.glb`, source in `blender/`) with
per-floor groups, photographic CC0 PBR textures, and procedural engineering
system layers overlaid in the same grid. New geometry (street cars) is
authored with Sculta (`sculta/`, exported to `public/3d/car_sculta.glb`).
The home story
writes scroll progress to `src/three/sceneState.ts`, read inside `useFrame`
by `src/three/HomeScene.tsx`. Building view modes (complete, architectural,
structural, per-system isolation, underground, wireframe, transparent,
x-ray, cutaway, exploded), a guided tour, room presets, a bounded
first-person walkthrough, and day/evening lighting are driven from
`HomeExperience.tsx` props. Models are illustrative — not
manufacturer-exact product models or a real customer project.

### Run

```bash
npm install
npm run dev
```

Dev server: http://localhost:5173

Production:

```bash
npm run build
npm run start
```

### Change the look / motion

- Site copy, systems, services, tour steps, rooms and components: src/lib/content.ts
- Building colours/materials and system traces: COLORS / TRACES in src/three/BuildingModel.tsx
- Camera story and default view: CAMERA_STORY / DEFAULT_VIEW in src/three/HomeScene.tsx
- Quality (DPR/shadows) detection: src/three/sceneState.ts

### Test the WebGL fallback

- Disable WebGL in the browser (or open in a context without WebGL). The site renders a static gradient fallback in the same layout; no error is shown.
- To simulate reduced motion: OS "Reduce motion" setting, or in DevTools emulate `prefers-reduced-motion: reduce`. The scene freezes (no smooth scroll / camera movement) and content remains usable.

### Notes / decisions / placeholders

- 3D stack: Three.js via React Three Fiber + Drei; scroll story via GSAP ScrollTrigger. Geometry is procedural (no GLB/Draco/KTX2 assets in this repo).
- Supplied social proof (251 followers, 4.8 rating, 18 reviews, 7 areas) lives in `socialStats` in `src/lib/content.ts` — update only when live values change.
- OG image is a static SVG (`public/og-hero.svg`) used as the social fallback.
- Placeholder/real-content note: the site currently has no project photography, testimonials, or case studies. The design uses real business facts (14 disciplines, 5 chapters, 7 service areas, 4.8★ / 18 reviews, contact details) and marked UI readouts; add real project photos/case studies when available for stronger proof.
- Build/runtime note: `npm install` was used (Yarn 4 on this machine attempted a migration and left `.yarnrc.yml` / `.yarn/`; `yarn.lock` also changed). Revert those files if you want to keep the original Yarn setup.
