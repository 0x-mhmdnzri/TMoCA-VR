# Terrain and horizon

## Current system (December 2026): measured terrain, src/geography.ts

The Alborz and the Tehran plain are real 3D terrain from the Copernicus GLO-30 DSM (nine tiles, N34–N36 × E050–E052, from the AWS open-data bucket). They are no longer a sky backdrop. pipelines/geography.py reprojects the mosaic to two 2049 × 2049 grids in an azimuthal equidistant projection about the site: 30 m spacing to ±30.7 km and 120 m spacing to ±122.9 km. The shader draws them as clipmap rings with a d²/2R curvature drop. Heights are not scaled. Inside 5 km the 30 m grid is smoothed (Gaussian, 3 cells), fading out by 9 km, so rooftop clutter in the DSM does not turn into spikes. Mountains keep the unsmoothed data. Between 450 and 1100 m the heights ease from the site datum so the measured surface meets the modelled ground.

The camera keeps 0.045 m near, moves its far plane to 180 km and uses a logarithmic depth buffer, so nothing is clipped up to the horizon and the near geometry keeps its precision. Building massing from 500 m to 15 km comes from OpenStreetMap (BBBike Tehran extract, pipelines/skyline.py). The run on 21 December 2026 gave 44,577 envelopes, 6,077 of them with a tagged height or level count. The rest are estimated at 2–6 storeys and are oriented rectangles, not building models.

Checks run on the generated grids (21 December 2026). The summit heights were also read independently from the same tiles through an exact WGS84 → ENU transform:

| Summit | Distance | Elevation angle from 1.65 m | Grid | Source DSM, 30 m |
|---|---|---|---|---|
| Tochal | 19.37 km, bearing 7.9° | 7.87° | 3953.2 m (30 m grid) | 3952.9 m |
| Damavand | 70.4 km, bearing 67.3° | 3.21° | 5588.0 m (120 m grid, box-resampled) | 5596.9 m |

The curvature drop is 29 m at Tochal and 389 m at Damavand. The site cell reads 1242 m after the near-ring easing; the DSM itself gives 1244 m there. Published summit heights (Tochal about 3,964 m, Damavand about 5,610 m) sit a little above the 30 m DSM, as expected for a cell average. The DSM is a surface model. Inside the city it includes buildings and tree canopy, which the smoothing suppresses.

Shading: normals from the height grid, a sun self-shadow march (14 steps, 4 on software), and snow by elevation, slope, sunlit side, hollowness and aspect for four modes: seasonal, clear summer, clear winter and showcase. Sediment banding changes reflectance only and is procedural. Snow lines, rock and soil colours, visibility and cloud are settings, not observations. reports/TEHRAN_CRYSTAL_CLEAR_ULTRA.json lists them.

Data credits and licences: public/geography.txt and reports/ASSET_LICENSE_REGISTRY.json. The DEM tiles, the OSM extract and the generated public/tehran-*.bin and public/skyline.bin stay out of git. Rebuild them with the two pipelines (README, Geographic data).

Not done: no photograph has a registered camera, so the silhouettes have been compared with Commons photos by eye only (references/geography/metadata/photos.json). No GPU frame times were measured. The checks above ran on SwiftShader.


### 4K before/after (2026-12-21, SwiftShader, 3840 x 2160)

**Builds compared:**
- **Before:** main at 2d9d4e3, 'clear' weather.
- **After:** main after the geographic-depth merge, default `TEHRAN_CRYSTAL_CLEAR_ULTRA` profile.

**Views:** four fixed views from `pose()`:
- roof looking north (bearing 8°);
- roof looking toward Damavand (bearing 67°);
- ground looking north;
- roof looking west at 13:20 UTC.

**Storage:** the images and 100 % crops stay local in `reports/BEFORE_AFTER_COMPARISONS/depth-4k/` (gitignored).

**Measurement:** the band holding the horizon (rows 33–47 % of the height), on grey values.

| View | Std dev before | Std dev after | Mean \|Laplacian\| before | Mean \|Laplacian\| after |
|---|---|---|---|---|
| roof north | 8.0 | 11.3 | 0.30 | 3.84 |
| roof Damavand | 9.8 | 12.3 | 0.22 | 1.79 |
| ground north | 54.6 | 62.1 | 10.71 | 14.68 |
| roof west, evening | 13.5 | 35.9 | 0.20 | 0.75 |

**What was seen:**
- **Before:** a white ridge band floats above a haze wall. The city fades out within a few hundred metres.
- **After:** the DEM ridges of the Alborz appear behind the OSM massing. The Damavand cone is visible on the horizon at bearing 67°, 70 km away.

**What the numbers mean:** higher detail here comes from removing fog and adding real geometry. Nothing is sharpened in post. These are software-renderer frames: they show what is drawn, not GPU frame times.

**Visible artefact:** a few soft cloud puffs remain in the crystal profile. They come from cloud 0.02 and high 0.02 in the preset.

## Earlier versions (superseded)

The input is [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) in Terrarium format from elevation-tiles-prod, zoom 9, x 328–329, y 201. See [source attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The [site coordinates](https://mapcarta.com/W641200650) are approximate. Plan north assumes the main entrance faces west. Verify that bearing against a survey before claiming geographic alignment.

pipelines/horizon.py uses bilinear terrain sampling, earth curvature and 1024 bearings from 1.8 to 27.5 km. It saves the maximum apparent slope per distance band. Raster spacing is roughly 248 m here. The bands approximate depth without distant parallax or urban occlusion. The site perimeter uses inferred gentle relief beyond 85 m. The existing east lawn remains flat. No invented landmark buildings were added. Missing streets and surrounding city blocks are especially visible from above.

## Cycles revision

The current shader supersedes the original three bands with a terrain depth map. At 2,048 azimuths and 256 slope samples the pipeline finds the first intersection in the DEM from 1.6 to 27.5 km, encoding two slope components, range and coverage in alborz.png. The sun vector lights the slopes. Sampling every 80 m interpolates the original grid and adds no source resolution.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. [Source extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=51.384,35.706,51.397,35.717). The separate derived database public/context.json is supplied under ODbL 1.0. Rebuild with python3 pipelines/context.py followed by the path to the extract. In a local tangent plane the atrium is approximately 5 m west and 43 m south of the site coordinate. There are 515 non-museum outlines, only six with explicit heights or level counts, and 314 selected road and path ways. Widths, remaining heights, window patterns and positions of trees inside park 4294984 are inferred. Geometry is clipped around public movement. This is a coarse surrounding context. No geodetic registration or city-wide skyline survey was performed.

The final draw distance keeps 176 outlines whose first vertex lies within 320 m of the origin. Two have recorded heights or floor counts. The larger extract remains available for context and planting exclusions. The elevated test revealed a dark strip from low-angle terrain samples. The shader now fades ground slopes below 0.10 into haze, reaching zero terrain contribution at a slope of 0.012. Compare horizon-draft.jpg with after/alborz.jpg in the viewer directory.

## Integration audit, f87c831

At 60° vertical FOV, 1.65 m eye height, logarithmic depth and a 180 km far plane, the local origin and projection already cover the mapped terrain. The clear preset disables scene fog. Desktop rendering uses native pixel ratio outside the adaptive profile. The ordinary lens leaves depth of field disabled. The current height samples limit ridge resolution, particularly beyond 30 km. The OSM envelopes still omit individual roof shapes and use estimated storeys where tags are absent.

The merged baseline in reports/BEFORE_AFTER_COMPARISONS/merged-before showed a bare strip in the Alborz view. That test had rotated the camera after tree selection. It now refreshes plants before drawing. The terrain and OSM shaders now share a wavelength-dependent extinction integral along the line of sight. Snow accumulation uses a fixed southern exposure so it stays in place through a day. Shadow rays include the same curvature drop as the mesh. Procedural strata attenuate above their pixel sampling limit and unresolved window bays retain average contrast. No elevation samples or mapped coordinates changed.

## Native 4K follow-up

The first integrated render showed repeated horizontal bands on the slopes. I compared the 100 percent ridge crop with the private clear-day Tehran photograph and the Tochal snow reference. The sky conditions and viewpoint differ. The clear-day photograph shows broken rock faces and variations in shade across adjacent valleys. The second material pass uses a six-cell neighbourhood to distinguish broad gullies from narrow hollows, bends the sediment colour pattern across contours and darkens exposed rock. The snow mask uses both scales of shelter. Window spacing and reflectance now vary across the estimated OSM envelopes.

At the same winter time and view, mean absolute horizontal Sobel response in the 3040 × 240 horizon strip went from 2.81 to 2.75 to 2.85. Luma standard deviation fell from 13.91 to 13.71 to 10.92. This mixes sky, snow and terrain. The change does not establish better geometric accuracy. The DSM limits the silhouette and individual buildings remain visibly simplified. No photograph was applied to the terrain.

Use tests/depth_views.py with tags baseline-4k, integrated-4k and ridge-4k on the corresponding builds. The private full frames and 1:1 crops live in reports/BEFORE_AFTER_COMPARISONS. Run pipelines/depth_comparison.py to reproduce reports/depth-comparison.json.

The 1920 × 1080 pan check on the Radeon Pro 560X ranged from 3.64 fps in the court to 10.14 fps at the mountain view, below the 60 fps target. These are headless Chrome samples during concurrent validation, including CPU emulation. They do not establish a standalone display rate. See reports/motion-1080.json. XR frame rate remains untested.

## Stills beyond the viewport (21 December 2026, SwiftShader)

`still(width,height)` renders one frustum through `setViewOffset` tiles once the frame exceeds the GPU viewport. The tile limit is 4096 px a side. `tests/still.py all` ran on the merged branch (8585e04) at 09:00 UTC on 21 December, crystal profile, roof view toward the Alborz.

| Check | Result |
|---|---|
| 1200 × 700, six 400 px tiles against one tile | mean absolute difference 0.269 of 255 (0.004 before the origin/main merge) |
| 3840 × 2160 | 1 tile, 9 s |
| 5120 × 2880 | 2 tiles of 2560 × 2880 |
| 7680 × 4320 | 4 tiles of 3840 × 2160 |

The run with six tiles used the software path, so bloom and the volume pass were not in the frame. On the desktop path these passes run per tile, and their seams were not checked. The 7680 × 4320 crop at 100 percent shows the DEM ridges, drainage lines and the snow edge on the Tochal massif behind the OSM envelopes. No upscaling or sharpening is applied. The frames stay local in reports/BEFORE_AFTER_COMPARISONS/still/.

A fresh checkout had no public/tehran-*.bin or skyline.bin. The dev server then returned index.html, and terrain loading threw a page error. The loader now checks the byte length and continues without terrain, with a console warning. The rebuilt grids match the figures above: 3953.2 m maximum on the 30 m grid, 5588.1 m on the 120 m grid, and 44,577 envelopes, 6,077 of them with heights.

## Terrain and sky revision

The baseline Radeon capture showed a narrow, even snow edge and isolated soft cloud patches. The DEM and projection stay unchanged (60° vertical, 0.045–180000 m, logarithmic depth). Adaptive no longer suppresses the entire skyline at an indoor position threshold. This may increase indoor draw cost. Procedural folded bedding now varies across several scales, with pixel-footprint filtering, exposed facets and a broken seasonal snow boundary. Software omits the two finest scales. Cirrus has wind shear and fine streaks. These are visual estimates. The 30 m and 120 m source grids do not resolve individual rocks.

The comparison script selects Balanced and checks the WebGL drawing buffer. Earlier Adaptive viewport screenshots could include upscaling.

Nine pairs of 3840 × 2160 Chrome captures use the Balanced profile at 09:00 UTC on 21 December 2026. The simulated weather is TEHRAN_CRYSTAL_CLEAR_ULTRA. See `realism-comparison.json` and open `tests/compare.html` locally for an interactive split. The fixed Alborz strip's mean absolute horizontal Sobel response changed from 3.47 to 3.58. Standard deviation changed from 13.97 to 13.85. The strip also includes sky and city. These values do not demonstrate greater geographic accuracy. The six frame samples at each stop include transitions and concurrent work. They are unsuitable for throughput estimates. These captures precede the last perch and bird lighting adjustments.

The aerial image still has large open areas with simplified ground, and distant windows follow generated patterns. No new survey data was added.
