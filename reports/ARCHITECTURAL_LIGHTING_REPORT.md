# Lighting

> Superseded on 20 December 2026 by [the present light system](ENVIRONMENT_LIGHTING_ARCHITECTURE.md). Kept as history.
Static museum surfaces share one lightmap traced offline by pipelines/light.py. Only direct sun and its shadow are computed live. The numbers are in LIGHTING_CONFIGURATION.json.

**Nothing was measured in the museum.** Intensities are relative values matched to photographs by eye. They are not lux, and no lamp model is known.

## How it works
- 96 rays per texel and six diffuse bounces, with surface colours averaged per material.
- Sky, glazing and lamps are traced separately, so their balance can be changed without tracing again.
- 401 spotlight heads. Photos 71, 97, 99 and 117 show heads in the atrium; every position, including those in the galleries, is estimated. The eight heads on the inner piers and the extra rows in gallery 9 and the return hall are additions made because those spaces rendered darker than the photographs.
- Each head is dimmed from 25 to 160 percent so that floors under crowded and sparse tracks receive similar light. That is a design choice, not an observation.
- Picture lights are drawn on the wall around each painting and do not enter the bake.

## Limits
- One fixed time of day. The renderer computes a fixed Tehran afternoon from SOLAR_LIGHTING_CONFIGURATION.json. The bake reads the same direction and color. The plan bearing is estimated.
- Glass is treated as a white panel, not as a view of the real sky and trees.
- No specular bounces and no reflection probes: gloss uses the sky PMREM, darkened where the bake is dark.
- About 4 texels per metre, so small contact shadows are soft. Faint patches remain on the curved atrium walls.
- .5 percent of texels exceed the stored range and are clipped, mostly beside lamps.

## Integration with 03a9e8b

The 2048² atlas supersedes the earlier probes and Cycles floor texture for live rendering. The earlier floor bake is retained as a diagnostic only. The uncharted outer terrain uses the reserved outdoor sample and blocks rays heading below the museum. Without this occlusion, the reverse side of a thin floor could receive more light than the visible side. Run `python tests/check_light.py` after tracing to check the lightmap ID and lower hemisphere on seven gallery floors. The check covers sampled floor patches only.

The desktop volumetric pass now takes the penumbra width and scattering weight from each fixture profile. Visible dust is weighted by the beam core. These are authored display settings. Ground lamps and globes stay outside the indoor march. No fixtures moved and the baked lamp contributions are unchanged.

The warm shaft contribution now fades with the distance to the actual depth sample. Previously it also appeared at the arbitrary 46 m integration limit on long rays. Shadow samples outside the sun camera depth interval are excluded. The six paired contact samples use the projection matrix and render height to approximate a 55 mm footprint, clamped to 1–18 half-resolution pixels. This is a screen-space estimate. It cannot resolve missing lightmap detail on curved walls.

The Radeon run of tests/volume.py with --gpu passed at 800 × 512. In the winter-noon atrium, 9.06 percent of pixels brightened by more than two display levels. In gallery 2 at night the share was 43.41 percent. Both fractions increased at eightfold dust density. Mean change in the atrium was −3.884 levels, near the test limit of four. The check exercises the scattering pass. It does not verify a measured photometric contrast ratio or establish alignment of every scoop.

The additional forced-desktop SwiftShader run was stopped after more than 13 minutes without a result. The ordinary software path was checked separately by tests/test.py. It omits the desktop scattering pass.

The volumetric scallop angle now uses a plane perpendicular to each lamp aim. The authored core, halo, fixture registry and baked channels are unchanged. This adjustment does not measure the wall contrast.

Sun and accent dust now use drifting world-space cells with a smooth radial falloff instead of binary cell flashes. Ray marching can still undersample particles at long distances. The previous cylinder-specific bake filter remains in place.

On the Radeon Pro 560X at 800 × 512 with High explicitly selected, the normal dust pass changed mean display levels by −0.839 in the atrium and +1.696 in gallery 2. The fractions brightening by more than two levels were 16.73% and 36.20%. At eightfold density they reached 33.07% and 69.81%. These results are image differences, not photometry.
