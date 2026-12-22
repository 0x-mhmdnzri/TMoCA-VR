# Materials
Colours were matched to photographs by eye. The photographs are not colour calibrated and reuse of most is unverified, so none is projected onto the model.

| Material | Source | Reference | Roughness, metalness |
|---|---|---|---|
| Board-marked concrete, ochre outside | procedural | 11, 12, 58, 94 | about .8, 0 |
| Rubble stone | procedural | 52, 58, 406 | about .88, 0 |
| Setts | procedural | 57, 60, 69 | about .8, 0 |
| Court paving | procedural | 8, 402 | about .86, 0 |
| Studded rubber | procedural | 15, 130, 6091 | about .55, 0 |
| Slate floor, plaster | detail from photo 9501, CC BY-SA 4.0, Behrad.52.2020 | 9501 | .6 and .85, 0 |
| Carpet, lawn | procedural | 88, 107, 61 | about .96, 0 |
| Zinc | flat colour, seams modelled | 61, 68 | .55, .4 |
| Wood rail and skirting | flat colour | 66, 121 | .58, 0 |
| Glass | flat colour, no refraction | 57, 60 | .13, .6 |

Weak points: wood, zinc, steel and frames have no surface texture; glass metalness is a trick to get a visible reflection, not a physical value.

The study bake now unhides the packed floor receiver before selecting it and reads camera stops from the browser collision fixture. The runtime uses that AO mask on tile, carpet and rubber. A second procedural mask draws the guided path in the same coordinates and reduces roughness by up to 17 percent within the receiver area. This is an estimate of foot traffic. The route report contains endpoints, so the mask follows the actual walk polyline in src/layout.ts. Software skips both masks.

The desktop concrete shader samples a vertically stretched procedural map in world coordinates. It attenuates runoff on horizontal faces and increases it during rain. Two wider scales modulate grass colour across the park. Neither effect is derived from a survey or a photograph.
