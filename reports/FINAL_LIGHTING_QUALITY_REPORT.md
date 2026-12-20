# Light: where it stands
Done: live Tehran time and weather, computed sun, moon and stars, scattering sky, clouds, seasons, lamps indoors and out, indirect light for any hour, light in the air, manual and accelerated time, and an astronomy view that is marked as not real.

| Check | Result |
|---|---|
| Positions against PyEphem | passed, ASTRONOMICAL_ACCURACY_REPORT.md |
| Four whole days, 224 states | passed, DAY_NIGHT_TIMELINE_VALIDATION.md |
| Beams visible without greying the room | passed, volumetric-check.json |
| Walking, menu, time and weather controls | passed, tests/test.py |
| 29 routes | passed, tests/routes.mjs |

**Not shown by these checks:** agreement with light levels in the museum, speed on a real GPU, and anything on a headset.

Known gaps: no local reflections, no shadow of single clouds on the ground, no shadows from town buildings, no planets or Milky Way, hard shadow edges without a GPU, and a night that is deliberately brighter than reality.
