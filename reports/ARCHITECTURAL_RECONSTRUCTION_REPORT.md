# Architectural reconstruction report

Round of 23 December 2026. This report says what the museum geometry rests on. It does not repeat INFERRED_GEOMETRY_REGISTRY.json, which holds the evidence for each element.

## Source of the geometry

The building is generated in code by `src/build.ts`. Light is baked from it by `pipelines/light.py`. No mesh was imported from photogrammetry, image-to-3D, or a survey. The basis is plan 87, a rectangularised trace with no survey behind it. It is supported by about twenty photographs of the 254 in `../TMoCA/index.csv`. Every dimension is given in metres. The 11.8 m entrance front sets the scale for the solved heights.

The registry splits the elements into four groups:

| Group | Count | Status |
|---|---|---|
| Observed or documented, with inferred parts | 18 | 8 documented, 6 corroborated, 4 observed |
| Inferred | 11 | 9 inferred (low confidence), 2 unknown |
| Interpretive | 2 | lower levels −1 to −3 (no confidence); 107 artwork slots (low) |
| Real lower levels | — | existence, depth and layout unknown |

"Corroborated" means two or more photographs agree with the model. For example, the light scoops were solved from photos 0019, 0024 and 0057. Photo 0012 was held out, and the scoop width it gives is within 2 % of the model. That is the strongest geometric check in the project. It still rests on the assumed 11.8 m front.

## Checks run this round

| Check | Tool | Result |
|---|---|---|
| Mesh QA of the study export (9 meshes, 187,534 tris) | blender-asset-qa `qa_check.py` | Rejected. 3,535 coplanar, same-facing overlapping triangle pairs; degenerate faces in 5 meshes; no UVs (ASSET_QA_REPORT.md). |
| Do the overlaps flicker in the browser? | `tests/zfight_view.py` | No flicker shown in the 5 views where a camera could stand. A 1 mm move changed 0.3–7.6 % of pixels, as fine speckle. The same-pose control changed 0 %. build.ts was not changed. |
| Photo against render, 4 hand-placed cameras | `pipelines/matchview.py` | SSIM 0.25–0.42. The cameras are **not registered**, so this does not measure geometric error (REFERENCE_RENDER_VALIDATION/README.md). |
| Volumes and collision | `tests/volume.py`, `tests/test.py` | volume.py passed. test.py: see FINAL_VISUAL_QUALITY_REPORT.md. |

## What was not done

- **No new measured geometry.** No survey, laser scan or calibrated photo pose was available. The brief asks for image-to-3D reconstruction from references. The blender-image-to-3d gates need calibrated or orthographic views, which no photo provides. AGENT.md also forbids presenting inferred geometry as measured. So nothing was reconstructed from images.
- **The overlaps found by QA were not merged away.** Without a visible defect, a rewrite of build.ts would risk the tested bake and collision for no shown gain. The cells are listed in BLENDER_SKILL_RUNS/zfight.json in case a later headset or GPU view shows flicker.
- **The lower levels, library, cinema, shop and café stay provisional.** No public route was added through uncertain connections.

## Changes to building-related code this round

- `src/fixtures.ts` and `src/art.ts`: 33 of the 107 slots had no aimed lamp. Each slot now tries the normal 1.7 m reach, then a wider reach (0.6–6 m along the wall, 3 m across). If both fail, it gets its own ceiling accent head (`addAccent`) 6 cm below the ceiling. Every candidate head must now have a clear line to the work. `hang(scene)` casts a ray from the head to the point 0.2 m in front of the wall against the opaque museum meshes built so far. A blocked head is skipped. An added head tries 1.7, 1.3, 2.2, 1.0 and 2.8 m out from the wall. On the software path this check adds 1.8 s to loading (measured once in headless Chrome). The added heads are **settings, not documented fixtures**, and they are listed as such in INTERIOR_LIGHT_FIXTURE_REGISTRY.json. The static geometry did not move. The light was rebaked because the lamp set changed (LIGHTING_LOOKDEV_REPORT.md).
