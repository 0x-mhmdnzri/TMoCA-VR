# Indirect light

> Historical local study. For the integrated runtime see [the current lighting report](ARCHITECTURAL_LIGHTING_REPORT.md).

src/bake.ts builds a 120 × 18 × 132 metre-spaced RGB volume from roof lights and tracks. Segments crossing recorded walls are rejected at the sampled height. Trilinear sampling gives fixed spatial falloff. The two floor contact textures remain active. This is an empirical diffuse approximation. It misses ceiling occlusion, interreflection, visibility through movable doors and directional irradiance.

The ten Mitsuba images are intermediate 320 × 200 diffuse reference studies at 12 samples per pixel and five path levels. The mesh exporter omits transparent surfaces, leaf cards and detailed materials. Emission depends on face orientation and room 2 is severely underlit. Noise and the missing fixtures preclude quantitative photometric calibration. The darker atrium motivated a reduction in probe gain.

## Cycles revision

Blender 4.4.3 Cycles receives the exported static triangle batches in metres with Y up converted to Z up. Transparent panes, alpha-tested foliage, artworks and changing doors are excluded. Receiver quads follow gallery elevations and ramps 25 mm above the floor. A 704 × 704 non-color atlas covers 88 m square. It records direct and indirect diffuse energy at 48 samples, up to four diffuse bounces, with a five-pass separable filter. The sun is added only after the bake to avoid duplicating real-time direct sun. The shader blends this daylight and fixture term with the existing probes on gallery floors. Walls and ceilings still rely on the approximated volume. The atlas clamps highlights and omits the upper service rooms, which overlap the lower floor in plan. Emission, reflectance and gain are estimated. Eight additional denoised 12-sample Cycles views are available in OFFLINE_REFERENCE_RENDERS. Their reduced materials and missing assets make them lighting studies.
