# Blender export validation

Tools: blender-export-pipelines `export_asset.py` and `check_export.py`, Blender 5.3.1. Results: BLENDER_SKILL_RUNS/terrain_export.json and terrain_check.json.

| Item | Source in Blender | Re-imported GLB |
|---|---|---|
| File | n/a | masters/blender/export/tochal.glb, 14,713,948 bytes (gitignored) |
| Meshes / materials | 1 / 1 | 1 / 1 |
| Triangles | 524,288 | 524,288 |
| Extent | 15,360 × 15,360 × 2,438.2 m | 15,360 × 15,360 × 2,438.2 m |
| Centre | (0, 0, 1,219.1) m | (0, 0, 1,219.1) m |
| UVs | present | present, `--require uv` passed |
| Images | 0 | 0 |

Verdict: pass. Scale, orientation and extent survived the round trip.

Not done: loading this GLB in the Three.js runtime. The runtime already builds the same terrain from public/tehran-30.bin and tehran-120.bin with the georeferenced ENU transform, curvature drop and multi-resolution grids (src/geography.ts). A second copy would duplicate it at 14 MB. The export shows the pipeline works if a Blender-authored asset is needed later. No museum geometry was exported, because src/build.ts remains the source of truth for the building.
