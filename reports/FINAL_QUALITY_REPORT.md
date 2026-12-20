# TMoCA rendering and reconstruction study

**Integration with 03a9e8b.** The current renderer uses the new [whole-building lightmap](ARCHITECTURAL_LIGHTING_REPORT.md), synthetic sound and rubber surface on the atrium ramp. The project keeps the local solar model, terrain, mapped city context and architectural refinements. [Three-way comparison](BEFORE_AFTER_COMPARISONS/sync/index.html) (local only) · [Measured results](MERGE_BENCHMARKS.json).

### Integration checks

All three captures use identical stop positions and 640 × 400 Chrome SwiftShader canvases. Each uses its native exposure target, 1.06 indoors in the local build and 1.5 in both newer builds. The [measurements](MERGE_BENCHMARKS.json) are medians of three synchronized redraws after warmup. They are short software samples, not headset or hardware timings.

| View | Local ms | 03a9e8b ms | Combined ms |
|---|---:|---:|---:|
| Atrium | 159.0 | 140.9 | 132.4 |
| Oil hall | 150.1 | 147.1 | 122.6 |
| Gallery 9 | 135.3 | 114.6 | 115.3 |
| Entrance | 197.2 | 171.5 | 202.3 |
| Court | 221.6 | 156.6 | 199.4 |

The median 8-bit luma of the same lower-centre patch in gallery 9 rose from 5 to 77 in the combined build. Native exposure changed as well as lighting. The wall in gallery 7 remains bright. Pixels with all three channels above 245 occupy 7.81% of that frame versus 14.02% upstream and 2.24% locally. These are image diagnostics, not calibrated light measurements. Curved atrium wall mottling remains visible.

The integrated browser test traversed the entrance and checked the sound context switching between running and suspended. The 29 route checks and the post-bake floor visibility test passed. The atlas maps 401 estimated fixtures to layout 1441-705660. No physical headset or dedicated GPU was tested.

## Earlier Cycles study

The rest of this document describes the local build before integration. Cycles remains an offline diagnostic. Photographic equivalence and headset readiness remain unverified.

[Open the comparison viewer](BEFORE_AFTER_COMPARISONS/index.html) for 15 paired navigation viewpoints, independent views, selected photos, seven desktop shader checks and eight Cycles studies. Open [the editable Blender study](OFFLINE_REFERENCE_RENDERS/TMoCA-study.blend) for the exported architecture and packed diffuse atlas. Blender is a diagnostic copy. The interactive experience remains in Three.js.

## Changes supported by evidence

- Photo 9501 informed the curved beams in gallery 5. The first taper obscured the wells in the independent south view. A narrower taper and lower diffuser exposed the glazing. The camera, taper and light transmission are estimates.
- Blender 4.4.3 traced direct and indirect diffuse light from the aperture and lamp batches onto gallery floor receivers. A 48-sample 704 × 704 lightmap augments the probes. The atrium and vertical surfaces still rely on approximations. The [lighting report](GLOBAL_ILLUMINATION_REPORT.md) records the exclusions.
- The [geographic report](MOUNTAIN_AND_TERRAIN_REPORT.md) covers the terrain depth lookup, street geometry and Laleh Park planting. Of 515 surrounding outlines, 509 lack a measured height or floor count in the extract. The final 320 m cutoff retains 176 buildings, two of which have explicit heights or level counts. Unknown heights and facade patterns are inferred. City geometry is visual only.
- Concrete and rubble now use a procedural pore map, including normal and roughness variation in the PBR path. No new photographic texture was extracted. The [architecture report](ARCHITECTURAL_COMPLETENESS_REPORT.md) and [evidence register](local-revision/INFERRED_GEOMETRY_REGISTRY.json) distinguish measured evidence from assumed geometry.

## Browser measurements

The benchmark precedes the final distant-building cutoff and haze correction. Exterior screenshots were refreshed after that adjustment. Chrome SwiftShader in an 800 × 500 viewport, three explicit draws per viewpoint with synchronization. The previous run sometimes retained a reduced motion resolution. Compare timings only where the actual dimensions match. CPU load, short sample windows and program warmup affect the numbers. These are software render timings in milliseconds. They do not predict headset or GPU frame rates.

| View | Previous pixels | Previous ms | Current pixels | Current ms | Calls | Triangles |
|---|---|---:|---|---:|---:|---:|
| entry | 800 × 500 | 404 | 800 × 500 | 590 | 111 | 185,402 |
| air | 800 × 500 | 541 | 800 × 500 | 625 | 258 | 275,178 |
| garden | 800 × 500 | 343 | 800 × 500 | 522 | 86 | 143,974 |
| court | 800 × 500 | 517 | 800 × 500 | 773 | 217 | 219,028 |
| 1 | 480 × 300 | 333 | 800 × 500 | 251 | 70 | 86,854 |
| 2 | 800 × 500 | 715 | 800 × 500 | 968 | 59 | 120,662 |
| 5 | 800 × 500 | 529 | 800 × 500 | 720 | 242 | 229,874 |
| 7 | 456 × 285 | 175 | 800 × 500 | 398 | 74 | 70,574 |
| 9 | 496 × 310 | 218 | 800 × 500 | 275 | 69 | 68,186 |

See [all timings](local-revision/PERFORMANCE_BENCHMARKS.json), the [movement trace](local-revision/LOCOMOTION_VALIDATION.md) and [WebXR coverage](VR_RENDERING_VALIDATION.md). Entry, courtyard and garden drew more slowly in this run. The physical shader test forces the desktop material path on SwiftShader. The browser test uses the normal software fallback. Exposure and focal length were not calibrated to the source photographs, so photographic SSIM or PSNR would be misleading.

## Open issues

The surroundings still show schematic facade detail, sparse vegetation near the museum and visible ground transitions. Distant crowns use crossed cutouts. The static cloud layer has no projected cloud shadows. Several galleries lack calibrated illuminance and true specular reflections. No dense scan, complete service-level survey, live headset session or hardware performance validation is available. The placeholder exhibitions and inferred interior connections remain provisional. The illustrated quality target has not been reached.

## Reproduce locally

1. Run Vite at 127.0.0.1 port 5186. Use Python with Playwright, Chrome, NumPy and Pillow. Run `python pipelines/export_scene.py` for the static scene.
2. Run `blender -b --factory-startup --python-exit-code 1 -P pipelines/cycles.py` then `blender -b /private/tmp/TMoCA-reference.blend --python-exit-code 1 -P pipelines/save_study.py`. The current pipeline uses the macOS scratch directory.
3. Run `python tests/visual.py after`, `python tests/horizon.py`, `python tests/pbr.py`, `python pipelines/compare.py`, `npm test` and `npm run build`. Keep the initial and previous captures frozen. Keep the source photos local until reuse permissions are verified.
