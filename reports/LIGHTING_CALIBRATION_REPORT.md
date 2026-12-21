# Lighting calibration

## What "calibrated" can mean here

No light measurements of the museum exist in this project: no lux readings, luminance maps, fixture data sheets or HDR captures. The photographs are phone and camera JPEGs with unknown exposure and white balance. Photographs alone cannot give absolute light levels, so none are claimed. Every lamp output, colour and weather preset is a setting (reports/PHOTOMETRIC_CONFIGURATION.json).

What is calibrated is the geometry of light: where the sun and moon are, when it gets dark, which way surfaces face in the bake. These are checked against independent sources.

| Check | Method | Result, 2026-12-21 |
|---|---|---|
| Sun and moon positions, rise and set | tests/astro.py against PyEphem 4.2.1 for Tehran | largest error: sun 0.015°, moon 0.053°, stars 0.024°; sunrise and sunset within 3 s, moonrise within 13 s; no time-zone mismatches (reports/astronomy-check.json) |
| Whole days in summer and winter, overcast, night | tests/day.py, 224 states | passed. Summer noon: sun elevation 77.65°, azimuth 173.29°. Winter noon: 30.88°, 179.35° |
| Light in the air | tests/volume.py | ran without page errors; figures in reports/volumetric-check.json |
| Bake orientation | tests/check_light.py: no gallery floor sees sky from below | 0.0 % in galleries 2, 3, 4, 6, 7, 8, 9 and office levels B1 to B3 |
| Bake current with the geometry | `light.id` equals `bakedFor` in src/light.json | 1737-849596, after the merge with main (office study, lower hall, finer curves) |

## Changes this round

- **New bake.** After the merge with main: the office study, the lower hall, the finer arcs and 551 lamps; 1737 of 2048 atlas rows.
- **Probes below ground.** Main's office probes count only surfaces at or above their floor, because slab undersides face open ground in the trace. This branch had the same fix for its annex; main's version was kept.
- **Artworks take the light of their wall.** Frames, mats and plaques sample the baked light of the wall behind them. A new or moved work therefore needs no new bake, and it is never lit more than its wall.
- **Software path shadows.** The sun's shadow offset rose from 0.09 to 0.2. At 0.09 the zinc vaults showed light speckle in the aerial view. At 0.2 and at 0.35 the result is the same and clean.

## Left as they are

Two flaws from the previous round were looked at again in renders (software path, 2026-12-21) and were not changed:

- The clear summer noon sky renders as a muted slate blue at the zenith. Hazy Tehran noon skies are usually paler, but no calibrated sky photograph exists to tune against. The scattering model and haze are the same ones the day tests check.
- Near sunset, under scattered cloud, the clouds stay bright and cream-coloured while the ground is already dim. Clouds at altitude do keep direct sun longer than the ground, so some contrast is right; how much is a judgement for which no reference exists.

Tuning either one by eye would be a setting, not a calibration. They are listed here so they can be adjusted once a reference (an HDR or a RAW photo with known exposure) is available.
