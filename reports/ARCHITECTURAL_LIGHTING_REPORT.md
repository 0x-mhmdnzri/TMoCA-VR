# Lighting
All static surfaces share one lightmap traced offline by pipelines/light.py. Only direct sun and its shadow are computed live. The numbers are in LIGHTING_CONFIGURATION.json.

**Nothing was measured in the museum.** Intensities are relative values matched to photographs by eye. They are not lux, and no lamp model is known.

## How it works
- 96 rays per texel and six diffuse bounces, with surface colours averaged per material.
- Sky, glazing and lamps are traced separately, so their balance can be changed without tracing again.
- 401 spotlight heads. Photos 71, 97, 99 and 117 show heads in the atrium; every position, including those in the galleries, is estimated. The eight heads on the inner piers and the extra rows in gallery 9 and the return hall are additions made because those spaces rendered darker than the photographs.
- Each head is dimmed from 25 to 160 percent so that floors under crowded and sparse tracks receive similar light. That is a design choice, not an observation.
- Picture lights are drawn on the wall around each painting and do not enter the bake.

## Limits
- One fixed time of day. The sun direction is chosen, not computed for Tehran or a date.
- Glass is treated as a white panel, not as a view of the real sky and trees.
- No specular bounces and no reflection probes: gloss uses a generic room, darkened where the bake is dark.
- About 4 texels per metre, so small contact shadows are soft. Faint patches remain on the curved atrium walls.
- .5 percent of texels exceed the stored range and are clipped, mostly beside lamps.
