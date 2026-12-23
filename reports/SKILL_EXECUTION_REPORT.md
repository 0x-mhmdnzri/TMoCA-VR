# Skill execution report

Round of 23 December 2026. The eleven Blender skills live in `../.agents/skills/` (one level above this repository, not inside it). Every SKILL.md was read before use. Blender was not installed on the build machine. Portable Blender 5.3.1 (build 6dba84d904e6), the version blender-core recommends, was downloaded from download.blender.org and checked against the published SHA-256 (`7545c1e6…8005`). It runs headless from a local tools folder outside the repository. The machine has 8 CPU cores and no GPU, so Cycles ran on the CPU and Blender found no GPU backend.

All JSON results are in `reports/BLENDER_SKILL_RUNS/` and images in `reports/BLENDER_REFERENCE_RENDERS/`. Working `.blend` files and exports are in `masters/blender/`, which git ignores. `pipelines/blender_skills.sh` repeats the chain.

## Runner

`run_in_blender.py --tool NAME` refused every tool with `ambiguous tool bake_maps: use a script path`, because blender-texture-baking and blender-image-to-3d both ship a `bake_maps.py`. The documented alternative works: pass the script path instead of `--tool`. All runs below use it.

## What ran, on what, with what result

| Skill | Script | Input | Result |
|---|---|---|---|
| blender-core | env_report.py | the study scene (reports/OFFLINE_REFERENCE_RENDERS/TMoCA-study.blend) | ok. Metric, 1 unit = 1 m, AgX, Cycles, 9 meshes, 1 sun, camera `Reference`, 560 × 350. No GPU backend. |
| blender-asset-qa | qa_check.py, profile render | the 9 study meshes | **rejected** (pass false). 12 z-fighting groups, 3,535 coplanar same-facing overlapping triangle pairs, no UV maps, degenerate faces in 5 meshes, unwelded triangle soup. Details in ASSET_QA_REPORT.md. |
| blender-asset-qa | review_shots.py | DEM terrain | **failed**. Workbench needs an OpenGL context. Blender crashed with EXCEPTION_ACCESS_VIOLATION on this GPU-less machine, as blender-rendering warns. |
| blender-game-optimization | mesh_stats.py, budget web | study meshes; DEM terrain | 187,534 tris, 9 materials, 9 draw calls (study); 524,288 tris, 1 material (terrain). Both over the generic web prop budget, which does not describe a building or a 15 km terrain. No LODs were made from them. |
| blender-environment-kits | terrain.py `--heightmap` | 513 × 513 window of the measured Copernicus DEM around Tochal (public/tehran-30.bin, 30 m cells) | ok. 15,360 m square, real relief 2,438.2 m (1,515 to 3,953 m), mean slope 26°, 13.7 % rock by the tool's slope rule. The highest crop sample is 11 m below the published 3,964 m summit, which is within one 30 m cell of smoothing. Built from measured data, not noise. |
| blender-camera-framing | camera_frame.py `--create` | terrain | pass. Camera `TochalView` fitted 31.4 km south of the patch centre at 50 mm, looking north as from the city. Fill 1.0, no clipping. |
| blender-rendering | render_batch.py, Cycles | study `Reference` camera, 64 spp | ok, CPU, 147 s, `study-reference.png` (a skylit gallery). |
| blender-rendering | render_batch.py, Cycles | lit terrain, 48 spp, 1280 × 720 | ok, CPU, 40 s, `tochal-dem-cycles.png`. The first attempt was black: the empty scene had no light and the camera's default far clip of 100 m was shorter than the 31 km view. pipelines/blender_tochal_light.py adds a sun at the winter-solstice noon position from tests/day.py (elevation 30.9°, azimuth 179.3°), a Sky Texture with its disc off, and a 200 km far clip. |
| blender-texture-baking | bake_maps.py `--maps ao` | terrain, 1024 px, 16 spp | ok, CPU. `masters/blender/tochal_maps/T_Terrain_AO.png`. Not wired into the runtime: the runtime terrain shades from the height field directly (MOUNTAIN_AND_TERRAIN_REPORT.md). |
| blender-export-pipelines | export_asset.py, preset gltf | terrain | ok. 14,369 KB GLB, 1 mesh, 524,288 tris, no warnings. |
| blender-export-pipelines | check_export.py `--require uv` | that GLB | pass. Re-import has the same tris, the same 15,360 × 15,360 × 2,438.2 m extent, the same centre, and UVs present. |
| blender-pbr-materials | build_pbr_material.py `--preset concrete` | study mesh `stone` | ok. `M_Concrete_Lookdev` assigned. A preset material, not derived from photographs. |
| blender-lighting-lookdev | turntable.py, studio rig, 1 frame | study scene with that material | ok. 3 lights, 50 mm, rendered with render_batch in 28 s as `stone-lookdev.png`, a clay overview of the whole study model. |
| blender-image-to-3d | validate.py `--require-uv` | terrain master | ran with exit 0 but **checked 0 objects**. It only reads the skill's own master layout (LOW/HIGH collections), which the terrain does not use, so it validated nothing. |

## Custom checks built on the skills

- `pipelines/zfight.py` (bpy) finds where the qa_check overlaps are. It counts a triangle only when its centroid lies more than 1 mm inside a coplanar same-facing triangle. Result: 3,535 pairs in 925 two-metre cells, spread over floors, ceilings and walls. It writes reports/BLENDER_SKILL_RUNS/zfight.json.
- `tests/zfight_view.py` asks whether the overlaps show in the browser. At each cell where a camera can stand it renders, renders again from the same pose as a control, then moves 1 mm. The control changed 0 % of pixels everywhere. The 1 mm moves changed 0.3 to 7.6 %. The difference images are fine speckle over whole surfaces, which fits sub-pixel texture shift. Z-fighting would appear as blotches bounded by triangle edges. Seven of the twelve top cells had no standable floor at the chosen viewpoint. Conclusion: the overlaps are real in the geometry, but no visible flicker was shown in the five views tested, so build.ts was not changed on this evidence.

## What was not done, and why

- **Image-to-3D reconstruction of architecture or props.** The skill's gated phases need orthographic or calibrated reference views and a silhouette IoU gate. No photograph of the museum has a calibrated pose (CAMERA_CALIBRATION_REPORT.md). AGENT.md also limits generated geometry to generic, non-identifiable props and forbids presenting inferred geometry as measured. Nothing was reconstructed from images in this round.
- **Re-exporting the museum through Blender into the runtime.** The runtime geometry is generated in src/build.ts from plan 87 and baked by pipelines/light.py. A GLB round trip would replace a tested pipeline with no measured gain. The study scene is an export of the runtime, not a master.
- **8K/16K master textures from photographs.** AGENT.md forbids using photographs as textures.
- **GPU timing, Workbench review sheets and EEVEE previews.** All need a GPU or an OpenGL context, and this machine has neither.
