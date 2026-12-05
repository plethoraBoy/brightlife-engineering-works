# Stage 4 test-render review

Views (1280×720, 64 samples, OPTIX GPU, HDRI puresky, trees/cars omitted):
`test_lowangle.png`, `test_threequarter.png`, `test_elevated.png`,
`contact-sheet.png`. Render times ~6s each.

Checks: scale ✓ (3.2 m floors, 2.1 m doors read correctly at low angle) ·
shadow direction ✓ (sun front-right high, shadows fall back-left in all
views) · glass reflects sky ✓ (low-angle windows show blue sky/cloud
reflection) · material variation △ (plaster/concrete photographic but
subtle at distance) · texture tiling △ (far-field plane repeats visibly
uniform) · noise ✓ (denoised clean at 64 samples) · floating objects ✓
none seen (balconies, AC units, railings seated) · primitive geometry △
(building masses convincing; neighbours are textured boxes).

## Problems ranked by visual impact
1. **Far ground plane flatness** (wide views): uniform dark speckled carpet
   to the horizon edge; no pavement patches, plots, or variation.
   One fix pass applied: texture scale 0.08→0.16, tint lightened to blend
   with HDRI horizon, world strength 0.38→0.6. Improved, still plain.
2. **No trees/cars/people**: plot corners and street read empty/sterile.
   By spec (no CC0 models sourced; placeholders omitted). Accepted, logged.
3. **Neighbour buildings flat**: generated facade texture reads at
   distance but big pale side walls are blank in three-quarter view.
4. **Sky dull grey** in wide views: puresky HDRI is soft/overcast by
   design; low-angle view (more sky) reads better than wide views.
5. **Shopfront not framed** in any test view (below low-angle frame edge);
   sign band visible, glazing/door unverified in stills.
6. **Slab-edge bands read as dark stripes** every floor — plausible as
   design bands, slightly graphic at distance.

## One fix pass (done)
Far-field material (scale/tint) + HDRI world strength; re-rendered all
three views and rebuilt the contact sheet. Remaining items above are
accepted for final stills or logged PARTIAL.
