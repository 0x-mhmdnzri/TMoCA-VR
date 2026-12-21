# Photographic research and high-fidelity reconstruction: final report

Round of 2026-12-21. Every statement below was implemented, then run or looked at. What could not be checked says so.

## Done

| Area | What changed | Checked by | Report |
|---|---|---|---|
| Image acquisition | `pipelines/acquire.py`: Commons category tree and searches in English, Persian, French, German and Spanish, plus Openverse. Free licences only, tie to the museum required, original bytes, SHA-1 and size checked, perceptual de-duplication against the 235 existing photos, one JSON sidecar per image, resumable state, per-download deadline. Sites without a reuse licence (Archnet, CAOI, tmoca.com, news) are recorded as leads, not downloaded | run against the live APIs | NEW_IMAGE_DISCOVERY_REPORT.md, REFERENCE_IMAGE_MANIFEST.json, SOURCE_PROVENANCE.json |
| Labels and clusters | `pipelines/classify.py`: CLIP zero-shot labels, OpenCV quality, embedding clusters, SIFT/RANSAC overlaps | run on the new images | IMAGE_LABELS.json, IMAGE_CLUSTER_REGISTRY.json |
| Photo against render | `pipelines/matchview.py`: SSIM, PSNR, LPIPS, edge chamfer, ΔE for the current build and 1fe9629 | four photos on 1fe9629, two on the current build | REFERENCE_RENDER_VALIDATION/README.md |
| Curves | 3× finer arcs in the roof scoops, vaults, apse, niches and roof lights; cylinders by edge length. All curves now within 1.6 mm of their arcs | computed from the code | CURVATURE_VALIDATION_REPORT.md |
| Lower levels | this branch built three invented office levels; on merging with main they were removed in favour of main's office study, which follows the museum's published department key | merge: offices test and lower-hall test pass on the merged build | ARTWORK_INTERACTION_REPORT.md (merge notes) |
| Works on the walls | 108 slots, frames, mats, glass, 14 × 9 cm plaques; focus by centre ray, mouse, touch, keys and VR ray, blocked by walls; bilingual panel; curator upload, versions, restore, export; API contract for a server | browser test of focus, panel, upload, reload, versions, restore and visitor read-only view | ARTWORK_INTERACTION_REPORT.md, ARTWORK_SLOTS.json, ARTWORK_METADATA.json, ARTWORK_API_CONTRACT.md |
| Bug found and fixed | after a jump, the focus ray used the camera of the previous frame, so works did not take focus until the visitor moved | before and after in the browser | ARTWORK_INTERACTION_REPORT.md |
| Cinematic Ultra | 8192 shadow map, 48 volume steps, pixel ratio up to 3, farther planting detail, 45 maps at 2048 px swapped in and restored | browser: 45 of 45 swapped, all restored | CINEMATIC_ULTRA_CONFIGURATION.json |
| Materials | register of all 190 materials of the scene and the source of all 57 maps | dumped from the running build | MATERIAL_LIBRARY.json, TEXTURE_SOURCE_MAPPING.json |
| Light | new bake after the merge (1737 of 2048 rows, 551 lamps); software-path shadow speckle on the zinc vaults removed | check_light, day, volume, astro, renders | LIGHTING_CALIBRATION_REPORT.md, PHOTOMETRIC_CONFIGURATION.json |
| Diagnostics | `?inspect`: live or baked light only, albedo, normals, roughness, irradiance, depth, wireframe, UV, material id, geometry confidence | built; the page loads with `?inspect` (the comparison runs use it), the individual modes were not re-run this round | README |
| Inventory | 49 spaces with evidence layer, slots, wall lines and stops | generated from the build's own registers | ARCHITECTURAL_INVENTORY.json |

## Tests

On the build right after the new bake: `npm run build`, tests/check.py, tests/check_light.py, `npm test` (all routes), tests/test.py, tests/day.py (224 states), tests/volume.py and tests/astro.py all passed, and the light, collision and inventory registers were regenerated. The route test was then extended with a trip down to level −3 and back, and it passes. Two later changes were checked separately: the focus fix by the artwork test, and the software shadow offset by renders. `npm test` and the build pass on the final code; the browser tests were not rerun after these two changes, because the local preview server was stopped.

## Not done, or not possible

- **No photogrammetric mesh.** No dense reconstruction was attempted this round. The retained sparse reconstruction is diagnostic only, and Google Earth imagery may not be used. Geometry stays plan-based, with estimated heights.
- **No registered cameras.** The photo-to-render figures come from hand-placed cameras. The automatic search did not find the true viewpoints. The figures show no difference between the two builds, and no improvement is claimed from them.
- **No light measurements.** Sky, sun, lamps and weather are settings. Two remarks from the previous round (pale noon sky, bright sunset clouds) stay open, for lack of a reference to tune against.
- **No artwork data.** The 108 slots show eight placeholder compositions that say what they are. Real works come from a curator.
- **The curator tools are not security.** `?curator` with browser storage is for one person's preparation. Publishing for many editors needs the server in ARTWORK_API_CONTRACT.md.
- **No GPU and no headset here.** The GPU path was run by spoofing the renderer name on a software rasteriser. VR and real-time frame rates on hardware are unchecked.
- **Photographs are not textures.** Reference photos stay comparison data (AGENT.md). The board, tile and plaster maps take only a detail-band statistic from photo 9501. Nothing was upscaled or AI-completed.
- **The office study is conjectural**: main's rooms follow a published department list, but their places and the stair are estimates.
