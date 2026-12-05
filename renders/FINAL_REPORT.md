# Final report — render pipeline run (branch: render-pipeline)

## Stages
| Stage | Status | Reason / notes |
|---|---|---|
| 0 Machine | DONE | RTX 3070 Ti 8GB, OPTIX chosen, 119GB free disk, 32GB RAM. ffmpeg absent (not needed). |
| 1 Blender | DONE | 4.5.0 user-space portable; Cycles OPTIX sees RTX 3070 Ti. `--gpu` flag added. |
| 2 Building | DONE | brightlife_render.py absent → built on blender/build_building.py. Added shopfront, glass balustrades, rooftop railings, collections. PolyHaven CC0 PBR kept (ambientCG probed once; same license class, logged). |
| 3 Environment | PARTIAL | CC0 puresky HDRI wired. No CC0 tree/car/people models sourced → trees+cars omitted from stills per spec (logged). Road/kerb/footpath/compound/neighbours retained. |
| 4 Test renders | DONE | 3 views @1280×720/64sp GPU (~6s each) + contact sheet + ranked REVIEW.md; one fix pass (far-field + HDRI strength), re-rendered. |
| 5 Final stills | DONE | 5× 3840×2160 @384sp 16-bit PNG (90–131s each) + per-still .blend on disk (gitignored heavy binaries); 2400px WebPs committed in renders/web/. |
| 6 Motion + systems | DONE | 120-frame hero (1920×1080@128sp WebP, 1833s total): frame-0001 = 63KB, sequence = 7.2MB (both within limits, no re-encode needed). Poster copied. 6 system stills rendered with emissive highlights (~9–13s each). |
| 7 Website | SKIPPED | docs/WEBSITE_BRIEF.md missing → skipped per run instructions. Existing site unchanged in this run. |

## Files produced
- renders/LOG.md — timestamped run log (all stages)
- renders/test/ — 3 test stills, contact-sheet.png, REVIEW.md
- renders/final/ — 01_lowangle_hero, 02_threequarter_street, 03_balcony_closeup,
  04_exploded_cutaway, 05_dusk_threequarter (.png 16-bit + final_01..05.blend; gitignored, on disk)
- renders/web/ — 2400px WebP copies of the five finals (committed)
- public/renders/hero-frames/frame-0001.webp … frame-0120.webp (7.2MB total)
- public/renders/hero-poster.webp (= frame 1)
- public/renders/system_electrical.webp, system_security.webp, system_network.webp,
  system_fire.webp, system_automation.webp, system_mep.webp
- blender/build_building.py (extended: --gpu, --hdri, --omit-trees-cars,
  --render-test-views, --render-finals, --render-hero, --render-systems,
  collection classification), blender/gpu_check.py, make_contact_sheet.py, to_webp.py
- assets/ASSETS.md (asset register), assets/hdri/kloppenheim_06_puresky.hdr

## Assets used
See assets/ASSETS.md: Poly Haven CC0 textures (plastered_wall, painted_plaster_wall,
brushed_concrete, concrete_floor_01, asphalt_01, marble_tiles, oak_wood_planks,
grey_plaster) + kloppenheim_06_puresky CC0 HDRI; in-script generated leaf/facade
textures; all geometry script-authored illustrative.

## Known visual weaknesses (ranked)
1. Far ground plane: uniform dark speckled carpet to a hard horizon in wide views.
2. No trees/cars/people in stills (spec-compliant omission; web GLB still has stylised trees).
3. Neighbour buildings: flat generated facades, blank side walls in three-quarter views.
4. Puresky HDRI sky reads dull grey in wide shots (softer than a sunny Chennai sky).
5. System-highlight stills: emissive overrides are blown-out pale (esp. MEP cyan) — diagnostic, not presentation grade.
6. Shopfront glazing unverified in final stills (below frame in hero views).

## Is the output photorealistic?
**No.** The low-angle hero and balcony close-up approach convincing architectural CGI
(photographic plaster, sky-reflecting glass, real shadows), but wide views expose the
flat far ground, texture-box neighbours, and empty (treeless) plot. Honest label:
high-quality real-time/Cycles architectural visualization, not a photograph.

## Decisions needed before merging to main
1. GLB variant: KTX2 6.66MB (current on photoreal-blender-rebuild) vs WebP 3.19MB (commit 9107c7f) — smaller download vs GPU-ready textures.
2. Heavy final binaries (renders/final PNGs ~40MB each + 17.8MB blends ×5, gitignored on disk): commit via Git LFS, release assets, or leave local-only?
3. Accept treeless final stills as-is, or source/license proper CC0 vegetation + vehicles and re-render Stage 5/6?
4. MEP/system highlight intensity: dial emissive down before using system stills publicly?
5. Stage 7 remains blocked until docs/WEBSITE_BRIEF.md is supplied.
