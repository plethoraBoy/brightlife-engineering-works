# Sculta assets

Sculta (https://github.com/wrong-nebula/sculta) is the headless 3D modeling
engine used for new geometry. It is a pure-Rust alternative to headless
Blender: CLI, WASM npm package, MCP server and agent skill.

Run scripts with the zero-install npm package (WASM, no Rust toolchain):

```
npx -y sculta-3d eval --strict --out public/3d/car_sculta.glb sculta/car.sculta
```

- `car.sculta` - the street car used by `src/three/SiteCars.tsx`
  (4.35 m long, 8 PBR materials, ~2.3k faces, watertight).

Notes:

- Units are metres by default; Z is up. Export is glTF (`.glb`).
- The building itself is still the baked Blender GLB in `public/3d/`.
  Sculta has no map-baking or photoreal renderer, so the existing
  `blender/` scripts remain the only way to regenerate the baked building.
  Sculta replaces Blender for new modeling work, not for baking.
- Materials export as PBR factors (no textures); the web scene upgrades
  the paint material to clearcoat in `SiteCars.tsx`.
