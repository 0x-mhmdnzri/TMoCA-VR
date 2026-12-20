# Reconstruction audit
The mesh is a real-time plan-based interpretation. There is no validated dense reconstruction. See compare.html for paired images and geometry.json for the confidence register. Reference cameras are visual approximations. The plan was rectified and read manually, not metrically surveyed. Models 0, 2 and 3 of the earlier experiment are excluded. The 245 points of model 1 are preserved as diagnostic XYZ RGB, not used as a metric frame. Intrinsics vary from about 2 to 151 million pixels, so low reprojection error did not justify calibrated photogrammetry, MVS, splats, NeRF or pixel-level SSIM claims.

The upper and lower west connections, ceiling heights, garden, entry, cafe, library and cinema are provisional. Service rooms are furnished interpretations. Ground is a constrained height field, not rigid-body simulation. Rotated perimeter corners, intermediate slopes and the southern exterior diverge from the original photos. No metric claim is made for gallery IDs. Paintings are invented placeholders. Real artworks and recognizable sculptures are absent. WebXR code was compiled, not tested with an immersive device. Controller and tracking behavior, comfort, room-scale clipping and performance still need device tests. Headset vignette, dense capture and advanced streaming are not present. Indirect light is baked from estimated sources (ARCHITECTURAL_LIGHTING_REPORT.md); audio is synthesized.

## Court
The court follows the diagonal layout of plan 87 with five levels. Riser counts were read from photographs 6, 14, 82, 84, 127 and 128; the riser height is an estimate. The earlier link from the lower hall to a court at -4 m was an error and has been removed. Gallery 5 has its chamfered corner and glazed door as drawn, with its western and southern niches and alcoves. Their ceilings and roof lights are inferred. Galleries 3 and 4 follow the plan as vaulted halls with crossings, north rooms and rounded ends, joined by the drawn ramps. The earlier direct door between them is now read as a window, and gallery 3's north room as a lower room entered from the court; both are interpretations. The sculptures visible in the photographs are omitted.

## Galleries
Galleries 2 to 9 now follow the rooms, ramps and openings of plan 87. Earlier versions numbered 7, 8 and 9 wrongly: 7 is the ramp beside the court. Still at odds with the plan: the atrium's two northern corners are cut on the inside only, the service rooms and round stair are closed volumes, and the library, bookshop and cinema are not on this plan level, so their places remain assumptions.

## Entrance and exterior
Rebuilt against photographs 1, 11, 12, 19, 22, 24, 57, 60 and 69. See geometry.json for what is observed and what is assumed.

| Was wrong | Evidence | Now | Still open |
|---|---|---|---|
| Front about 0.8 m too tall, opening too narrow | 19, 24, 69 | 4.3 m high, opening 6.2 by 3.1 m | height rests on people of assumed stature |
| Atrium light scoops 6.1 m wide | 19, 24, 57; checked on 12 | 4.6 m, copper panels on the front one | reach estimated |
| East vault of galleries 2, 3, 4 and 6 reversed | 4, 13, 61, 73, 89, 100, 6029 | both vaults glazed west, zinc falling east | radius estimated |
| Open doorway, pale tiles, plain handrails | 1, 19, 24, 57, 60 | hinged glass doors, setts, lantern posts, lattice | detail dimensions estimated |
| Outside concrete grey | 11, 12, 57 | ochre tint | matched by eye, not colour managed |
| Visit began inside | - | begins on the forecourt | - |

reports/comparisons/entrance.jpg is made locally and not committed, because reuse of the photographs is unverified. Its "before" column is the nearest earlier render, not the same camera.

Frame time without a GPU rose at the entrance, in gallery 5 and in the court, and stayed level in the atrium and gallery 2. Figures: PERFORMANCE_BENCHMARKS.json.

Not done: photogrammetric meshes or photo-projected textures, reflection probes, KTX2 and streaming, sculptures, and any test on a real GPU or headset.

## Surroundings and light, December 2026
See EXTERIOR_REFINEMENT_CHANGELOG.md, EXTERIOR_LIGHTING_VALIDATION.md and FINAL_LIGHTING_QUALITY_REPORT.md. The statements above about one fixed afternoon no longer apply.

## Checks
- Browser comparison captures at 760 × 480. Compare architectural proportions visually, not by pixel correspondence. Camera viewpoint, relative scale, lighting and materials differ. In the first revision the board-form sample produced a repeated edge motif, the lower aperture showed sky and seating obstructed a route. Corrected by reducing patch contrast, closing the chamber, adjusting furniture and checking routes.
- Collision regression covers the complete guided walk, connected galleries 2 through 9 in both directions, cinema, library/bookshop via cafe, the court in both directions on both sides of the basin, its gallery 5 and cafe doors, atrium threshold, curved ramp and exterior entry, plus spawn checks. This is sampled path coverage only.
- Browser tests used Chrome with SwiftShader, an artificial software rasterizer. No representative desktop GPU, mobile device, GPU timing query or XR refresh-rate data. Render calls exclude secondary passes. Atlas maps are derived approximations using the gallery 5 image by Behrad.52.2020 under CC BY-SA 4.0 (see sources.json). Retain that credit and license for derivatives. Other source reuse is unverified. Keep local.
