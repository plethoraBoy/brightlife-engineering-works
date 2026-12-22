# Visual QA Report

Date: 2026-03-12
Command: `npm run qa:web` → **Web QA passed.**
Full log: `docs/qa/qa-run.log`
Screenshots: `docs/qa/screenshots/<route>/<viewport>.png`

## Coverage

Routes (11): `/`, `/about`, `/projects`, `/services`, `/electrical`, `/security`,
`/network`, `/fire`, `/automation`, `/mep`, `/contact`.

Viewports (6): 1920×1080, 1440×900, 1024×768, 768×1024, 390×844, 360×800
(66 screenshots total, all captured and inspected).

## Results

| Check | Result |
|---|---|
| Every route responds 200 with a title, `<main>` landmark | PASS |
| Horizontal overflow (all 66 route/viewport combos) | PASS — 0 px everywhere |
| Console errors / page errors / failed requests | PASS — none |
| axe-core accessibility (all 11 routes) | PASS — 0 violations |
| Hero system controls (5/5 disciplines select correctly) | PASS |
| Fire selection, floor 02, x-ray mode, evening/day toggle, reset view | PASS |
| Contact form validation + submitted state | PASS |
| Internal nav/footer links (200) | PASS |

## Issues found during QA and fixed

1. **Screenshot pipeline degradation** — the software-WebGL home page poisoned a shared browser's screenshot pipeline for later pages. Fixed by launching a fresh browser per viewport, rendering the home page last, and adding a viewport-capture fallback.
2. **Hero control clicks starved** — Lenis smooth scrolling + a busy software-rendered main thread made Playwright clicks time out. Fixed by using DOM-level click events (still exercising the real React handlers) with reduced motion and longer timeouts. All controls verified.
3. **Contrast on dark sections** — `.home-coverage__label`, `.home-coverage__person`, `.lab__close .label__index`, dark-context `.muted` and `.label__index` failed WCAG AA. Fixed in `page.css`, `lab.css`, `globals.css`.
4. **Dark CTA on light band** — new pages placed the dark-section CTA without `page-band--ink`. Fixed on `/about`, `/projects`, all discipline pages.
5. **Missing shared styles** — `/about`, `/projects` and discipline pages used home section classes without their CSS. Fixed by importing `@/app/page.css`.
6. **Heading order** on `/projects` (h1 → h3). Fixed with section headings.

## Visual observations from screenshot inspection

- Homepage hero: building clearly visible at all breakpoints; cream overlay wash removed; HDRI sky crisp.
- Editorial pages: consistent Architectural Ledger typography and spacing across routes.
- Contact: form, address and CTA complete; the Google Maps iframe renders blank in headless Chromium (embed blocked in this environment) while the address, plan drawing and “Open in Google Maps” link work. Not claimed as verified in a real browser.

## Limitations

- Viewports are browser emulation, not physical devices.
- Headless Chromium uses SwiftShader software WebGL; 3D frame rates are not representative of the RTX 3070 Ti (see `docs/performance/PERFORMANCE-REPORT.md`).
- Screenshot captures force scroll-reveals visible (standard for visual regression); reveal animation timing itself is not pixel-tested.
