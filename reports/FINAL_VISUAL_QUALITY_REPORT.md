# Final visual quality report

Round of 23 December 2026, for the brief "Extreme Cinematic Photorealism, Environmental Authenticity & Natural Interaction Overhaul". Build machine: 8 CPU cores, no GPU. Every browser result below comes from headless Chrome on SwiftShader. No result comes from a GPU, a headset or a person looking at the scene. PHOTOREALISM_AUDIT.md has the row-by-row status.

## What changed in the scene

- **Gallery accent light.** Every one of the 107 slots now has an aimed head with a clear line to the work. Median wall contrast at night rose from 1.26 to 2.27. Works darker than their wall fell from 33 to 8. The 3:1–5:1 target holds for 21 slots, not for all (LIGHTING_LOOKDEV_REPORT.md).
- **Motion.** GSAP fades the panels, hint, loading cover and lamp level. The walk stops faster than it starts. No tween touches the camera or the XR rig (MOTION_ARCHITECTURE.md, WEBXR_MOTION_VALIDATION.md).
- **Slow-frame fix.** GSAP lag smoothing is off. On the software path it had stretched the 0.35 s loading fade to minutes. The end-to-end test, which timed out after the merge, passes again.

Nothing else visible changed. Geometry, materials, sky, terrain and planting are as they were at 287f067, apart from the light bake that followed the lamp changes.

## Tests on the final build

| Test | Result |
|---|---|
| `npx tsc --noEmit`, `npm test` | pass |
| `tests/test.py` (walk, plan jump, art switch, tour, language, phone layout) | pass, 7 min 47 s |
| `tests/check_light.py` | pass, 0.0 % sky-below on every gallery floor |
| `tests/day.py` | pass, 224 states |
| `tests/volume.py` | pass, no errors |
| `tests/astro.py` | pass (against PyEphem 4.2.1) |
| `tests/geography.py` (10 depth views; needs the Vite dev server, because it imports src modules) | pass, no page errors |
| `tests/contrast.py --night`, `--day` | measured (above); target not met everywhere |
| Blender chain (`pipelines/blender_skills.sh`) | 11 of 13 runs ok; review_shots crashed, image-to-3d validate checked nothing (SKILL_EXECUTION_REPORT.md) |

## Images

- BLENDER_REFERENCE_RENDERS/: three Cycles CPU renders (study scene 147 s, lit Tochal DEM 40 s, concrete look-dev 28 s).
- REFERENCE_RENDER_VALIDATION/: photo-against-render metrics, with cameras not registered.
- BEFORE_AFTER_COMPARISONS/: local only (gitignored), because the sheets contain photographs whose reuse is not cleared.

No new 4K before/after stills were made for the lighting change. The contrast JSON files are the evidence for it.

## Open

- Headset: stereo, comfort, 72/90 Hz timing (§26).
- Registered reference cameras and an independent visual judgement (P9, §30).
- GPU frame time for Cinematic Ultra and for the six added accent heads.
- Galleries 1, 5, 7 and 8, where the wall wash still equals the accent.
