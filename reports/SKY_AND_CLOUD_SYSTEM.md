# Sky and clouds

> Superseded on 20 December 2026 by [the present light system](ENVIRONMENT_LIGHTING_ARCHITECTURE.md). Kept as history.

The shader integrates a noise density field between 1.8 and 2.4 km using exponential transmittance and one additional density sample toward the sun. The disc thresholds approximate a half-degree diameter. High to low profiles use 16, 12, 8 and 5 samples. Software uses 5. Cloud positions are static. There is no cloud shadow projection, multiple scattering or temporal accumulation. The sky renders after opaque architecture.

The final software renderer integrates a linear HDR panorama at startup and samples it by ray direction. It assumes a fixed sky and ignores cloud parallax on software.

## Cycles revision

The latest version takes two density samples along the sun ray, plus a third on profiles with more than eight steps. Cinematic Reference, Ultra, High, Balanced, VR and Adaptive request 24, 16, 12, 8, 5 and 9 integration steps. The software panorama keeps five. Adaptive adjusts render resolution from frame intervals. The cloud layer is static and casts no terrain shadows.
