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

Submissions are written to the `contacts` collection in Firestore with
`name`, `email`, `message` and `timestamp`. Firebase web config lives in
`src/lib/firebase.ts`.

## 3D / motion system

This version renders a fixed WebGL scene behind the site (one persistent canvas). Sections drive scene state through `src/three/store.ts`.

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

All tunable values live in `src/three/config.ts`:

- `colors` — base, text, accent light
- `motion` — micro/reveal/scene timings and easing
- `loader` — loader duration and session key
- `camera` — fov/position
- `prism` — position, scale, rotation, float, spring stiffness/damping, material
- `caustics` — speed, intensity, colors
- `particles` — desktop/mobile counts and size
- `bloom` — threshold/strength/radius
- `grain` — opacity
- `renderer` — max DPR (desktop/mobile)
- `magnetic` — CTA magnetic radius and max movement
- `sceneStates` — per-section camera/prism/glow/beam/particle targets

### Test the WebGL fallback

- Disable WebGL in the browser (or open in a context without WebGL). The site renders a static gradient fallback in the same layout; no error is shown.
- To simulate reduced motion: OS "Reduce motion" setting, or in DevTools emulate `prefers-reduced-motion: reduce`. The scene freezes (no smooth scroll / camera movement) and content remains usable.

### Notes / decisions / placeholders

- Accent light: `#FFC977` (warm amber) to match the graphite + warm off-white palette and read as "light" against the prism.
- 3D stack: Three.js via React Three Fiber + Drei + postprocessing; smooth scroll via Lenis; section transitions via GSAP ScrollTrigger.
- The "work" cards are DOM cards with 3D drift/hover and refraction-style sheen; the WebGL scene carries the prism/caustics/beam/particles.
- Process particles assemble into a `14 05 4.8` number field (disciplines / system chapters / rating) to match real site content.
- OG image is a static SVG (`public/og-hero.svg`) used as the social fallback.
- Placeholder/real-content note: the site currently has no project photography, testimonials, or case studies. The design uses real business facts (14 disciplines, 5 chapters, 7 service areas, 4.8★ / 18 reviews, contact details) and marked UI readouts; add real project photos/case studies when available for stronger proof.
- Build/runtime note: `npm install` was used (Yarn 4 on this machine attempted a migration and left `.yarnrc.yml` / `.yarn/`; `yarn.lock` also changed). Revert those files if you want to keep the original Yarn setup.
