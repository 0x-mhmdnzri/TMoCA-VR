# Lighting look-dev report

Round of 23 December 2026. This round worked on the gallery accent light (brief P4: a work should read about 3:1 to 5:1 against its wall). Light levels, lamp positions and dimmers are **settings chosen for the scene**. None of them was measured in the museum (AGENT.md).

## Method

`tests/contrast.py` loads the built site in headless Chrome on SwiftShader, through `vite preview` on port 5191. It hides the works and renders the walls into a float target, so values are not clipped or tone mapped. For each of the 107 slots it compares the wall luminance at the slot centre with two points on the same wall, w/2 + 0.9 m to each side. The camera stands 4, 3.2 or 2.6 m back from the wall, whichever has floor. Night is 20 December 2026 at 17:00 UTC (20:30 in Tehran). Day is 08:40 UTC (12:10 in Tehran). Both use clear weather with the lamp setting forced on. The results are in `gallery-contrast-night.json` and `gallery-contrast-day.json`. This ratio is wall light only. It does not include the work's own reflectance or the eye's adaptation.

## What was wrong

1. **33 slots had no aimed head.** `aim()` looked for a free track head within 0.8–4.6 m of the wall and 1.7 m along it. Where none was in reach, the work was lit only by the wall wash. Median ratio of those slots: 0.48.
2. **Beams blocked before the work.** Many low slots had their dimmer at the 0.3 floor. The bake sets an accent dimmer from the first hit along the beam, so a floor value means the beam struck a beam, cove or vault within about 1 m of the head. The work never received it. No line-of-sight test existed.
3. **Far heads were capped.** The dimmer was distance² × 0.34, capped at 2.6. That cap is reached at 2.8 m, so a work 7 m from its head got about a sixth of the light that a work at 2.8 m got.

## Changes

| Change | File |
|---|---|
| Second search with a wider reach (0.6–6 m out, 3 m along) | src/fixtures.ts `aim(…, wide)` |
| A new ceiling head where no existing head serves the work, 6 cm below the ceiling, tried at 1.7, 1.3, 2.2, 1.0 and 2.8 m out | src/fixtures.ts `addAccent` |
| Line-of-sight test from head to work against the opaque museum meshes; blocked heads are skipped | src/art.ts `sight()`, `hang(scene)` in src/build.ts |
| Accent dimmer distance² × 0.24 (2.6 at 3.3 m, the old value there), up to 8 m and 15 | pipelines/light.py `dim()` |
| Light rebaked (12 pages, 96 spp, 6 bounces) and tests/check_light.py rerun: 0.0 % sky-below on every gallery floor | public/light-*.webp, src/light.json |

The lamp set went from 599 to 605: 107 accent (from 74), 459 wide, 24 ground, 15 globe. The added heads are a setting and are not seen in photographs. INTERIOR_LIGHT_FIXTURE_REGISTRY.json says so in its accent evidence. The dimmers now run from 0.25 to 7.56 (from 0.25 to 2.6).

## Results

| Night, lamps on | Before | Wider search and added heads | Plus sight test and dimmer rule |
|---|---|---|---|
| Median ratio | 1.26 | 1.56 | **2.27** |
| Slots in 3:1–5:1 | 13 | 18 | **21** |
| Slots at 3:1 or more | 26 | 31 | **37** |
| Slots below 1:1 (work darker than its wall) | 33 | 17 | **8** |
| Slots above 5:1 | 13 | 13 | 16 |

| Day | Before | After |
|---|---|---|
| Median ratio | 1.22 | **1.92** |
| Slots in 3:1–5:1 | 14 | 17 |
| Slots below 1:1 | 31 | 8 |

Per gallery at night, median (slots in 3–5 / slots):

| Gallery | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Before | 1.29 (0/14) | 1.22 (2/16) | 1.85 (1/12) | 1.06 (2/16) | 1.31 (1/12) | 2.12 (4/14) | 1.00 (0/3) | 1.29 (0/5) | 1.14 (3/15) |
| After | 1.54 (0/14) | 2.83 (4/16) | 3.29 (4/12) | 3.21 (6/16) | 1.19 (2/12) | 2.94 (3/14) | 1.01 (0/3) | 1.25 (0/5) | 1.69 (2/15) |

## The P4 target is not met

Only 21 of 107 slots are inside 3:1–5:1 at night, and 17 by day. Galleries 1, 5, 7 and 8 stay near 1:1. The centre and side readings there are almost equal, so the wall wash and daylight dominate the accent. Lowering those washers, or raising the accents only there, would be tuning by eye against no reference. That was not done. Eight slots are still below 1:1. G4-16 reads 0.0006 at every point, so its viewpoint probably samples a shadowed or wrong surface. It was not investigated further.

## Blender look-dev

blender-lighting-lookdev `turntable.py` built a three-light studio rig for the study scene with the preset concrete material. render_batch rendered it in Cycles on the CPU in 28 s (BLENDER_REFERENCE_RENDERS/stone-lookdev.png). It is a material check under neutral light. It does not calibrate the runtime.

## Not measured

GPU frame time with the extra heads, any headset view, and real illuminance in the museum.
