# Asset QA

Tool: blender-asset-qa `qa_check.py` in Blender 5.3.1. Raw results: BLENDER_SKILL_RUNS/qa_check.json and terrain_qa.json.

## Study scene (an export of the runtime's static geometry, 9 meshes)

Profile `render`, max-tris raised to 3,000,000 so that the overlap checks were not skipped. Verdict: **rejected**.

| Finding | Measured |
|---|---|
| Coplanar same-facing overlaps (z-fighting risk) | qa_check groups: concrete↔plaster 1,350 pairs, concrete 1,235, other↔plaster 899, other 826, concrete↔other 245, dark 236, concrete↔dark 190, plaster 124, aperture↔concrete 68, and 3 smaller groups. pipelines/zfight.py, which counts only true interior overlaps, finds 3,535 pairs in 925 two-metre cells. |
| Visibility of those overlaps | tests/zfight_view.py: no z-fighting pattern in the 5 testable views. The same-pose control changed 0 % of pixels. See SKILL_EXECUTION_REPORT.md. |
| Hidden back-to-back faces | 17 groups, the largest concrete↔dark with 838 pairs. These are walls built from both sides. They cost triangles but are not visible defects. |
| Degenerate faces / zero-length edges | carpet 48, concrete 316, dark 256, other 16, stone 208 |
| Duplicate vertices | every mesh. The export writes each triangle separately (triangle soup), so islands equal faces. |
| UV maps | none in the study export. The runtime uses world-space and lightmap UVs that the exporter does not write. |
| Lowest point | z = −4.34 m, the lower level. This is not a floating-asset error. |

Not changed in this round: build.ts geometry. The overlaps did not show as flicker in the tests run, and reworking wall construction would need a light rebake and route and collision retests. The degenerate faces come from zero-length segments in generated profiles. They are invisible at any zoom and were left alone.

## DEM terrain (blender-environment-kits output)

524,288 triangles, above the default 300,000 limit, so the overlap and floating checks were skipped by the tool (reported as `skipped`, not passed). No topology errors were reported. UV map present. The image-to-3d `validate.py` ran on the same file but recognised no objects (see SKILL_EXECUTION_REPORT.md).

## Not checked

Close-range visual review sheets (`review_shots.py`) crashed without an OpenGL context. Assets were inspected in Cycles renders and browser captures instead.
