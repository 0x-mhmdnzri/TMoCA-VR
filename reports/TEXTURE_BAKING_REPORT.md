# Texture baking

## Blender (blender-texture-baking)

`bake_maps.py --low Terrain --maps ao --res 1024 --samples 16` on the DEM terrain. Cycles on the CPU, automatic extrusion 437 m. The output is masters/blender/tochal_maps/T_Terrain_AO.png (gitignored). It is a diagnostic bake. The runtime does not use it, because src/geography.ts shades terrain occlusion and sun shadow from the height field at run time.

Not baked: normal maps from high to low. The study scene has no UVs and no separate high and low meshes. Every runtime surface is generated procedurally, so there is no sculpted source to transfer from.

## Runtime light bake (pipelines/light.py)

The museum's indirect light is baked by the project's own path tracer, not by Blender: 12 source pages, 96 samples per texel, 6 bounces, a 2048-row atlas. It was re-run twice in this round: after accent heads were added, and again after the sight test and the new accent dimmer rule. Each trace took 6 to 7 minutes on the 8 CPU cores, and tests/check_light.py passed after each (0.0 % sky-below on every gallery floor). See LIGHTING_LOOKDEV_REPORT.md. `light.py`, `inventory.py` and `registers.py` now accept `TMOCA_URL`, so the bake can read a built preview when port 5186 is taken.
