# Final report — hotel hero (`hotel-hero` branch)

Started from `render-3d-web`; `main` untouched. The user supplied
`E:\New folder (2)\hotels\hotels.blend` and the reference image of a stepped
terrace hotel, and asked for a new branch with the old building replaced and the
scene completed with cars, trees, lights and environment.

## What was done
- New branch `hotel-hero`.
- Inspected the user file read-only: 216 objects, 215 meshes, 23,401 tris,
  7 materials, one collection, a 168×230 m ground plane.
- Exported the building only (ground plane removed, joined, centred, scaled
  0.85) to `public/3d/hotel.glb` — 23,399 tris, 23.4 × 7.2 × 3.8 m.
- Integrated it into the hero: the old scripted building is hidden at runtime
  (site floor groups), the hotel is rendered with its glTF PBR materials under
  the HDRI environment, with shadows, SSAO, frame-time probe and disposal.
- Kept the site context: road and markings, compound, gate, cars, street
  lights, neighbour buildings and instanced trees.
- Reframed the camera for the lower building and regenerated the loading poster
  from the new canvas.
- Reduced the hero controls to the ones that still apply: system info rail,
  evening/day, reset, zoom. Levels, view modes, rooms, exploded, walkthrough and
  tour UI are no longer rendered (they need the engineering floor hierarchy).
- `docs/DECISIONS.md` D10/D11 record the file inspection and the integration.

## Honest limits
- The supplied model is a regular window-grid block; it is **not** the stepped
  terrace hotel in the reference image. A comparison render is in
  `docs/screenshots`.
- The render is real-time shading of a low-poly model with an HDRI: not
  photorealistic, and not a replica of any real project.
- The engineering system overlays no longer appear on the model.
- The site GLB still contains the hidden old building (download size, not
  visual).

## Verification
- `npm run lint` and `npm run build` pass.
- Playwright at 1440×900 and 390×844: 0 console errors, ~6.9 ms average frame
  time, no horizontal overflow; screenshots committed in `docs/screenshots/`.
- See `docs/PERFORMANCE.md` for measurements and caveats.
