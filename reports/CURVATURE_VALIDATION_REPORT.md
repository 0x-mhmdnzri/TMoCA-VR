# Curvature validation

This report covers how closely the triangles follow the curves the model defines. It says nothing about whether those curves match the building. The radii come from plan 87 (scaled at 8.8 px per metre) and from photographs. Nobody has measured them on site, and the registry keeps them as estimated values (`reports/INFERRED_GEOMETRY_REGISTRY.json`).

## Method

For a circular arc of radius *r* cut into chords of angular step Δ, the largest gap between chord and arc is the sagitta *r*(1 − cos(Δ/2)). The values below are computed from the step counts and radii in `src/build.ts` and `src/layout.ts`. For the elliptical vault the larger semi-axis bounds the error. Run on 2026-12-21; the arithmetic is reproducible with the formula above.

| Element | Code | Radius used | Step before | Max deviation before | Step now (`ARC=3`) | Max deviation now |
|---|---|---|---|---|---|---|
| Spiral ramp, outer edge | `atrium()`, 192 steps per turn | 9.0 m | 2π/192 | 1.2 mm | unchanged | 1.2 mm |
| Spiral ramp, inner edge | same | 5.85 m | 2π/192 | 0.8 mm | unchanged | 0.8 mm |
| Atrium roof scoops (quarter round, 4 arms) | `atriumRoof()` | 5.1 m rise | π/36 | 4.9 mm | π/108 | 0.5 mm |
| Gallery vaults (quarter ellipse) | `vault` in `galleries()` | ry 2.35 m, rx ≤ 3 m | π/28 | 3.7–4.7 mm | π/84 | 0.4–0.5 mm |
| Rubble apse, gallery axis | `apse()` | 1.95 m | π/14 | 12.3 mm | π/42 | 1.4 mm |
| Plaster niches (16 ends) | `niche()` | 1.65–1.93 m | π/16 | up to 9.3 mm | π/48 | up to 1.0 mm |
| Rubble shell round the niches | `apse()` from `niche()` | up to 2.23 m | π/14 | up to 14 mm | π/42 | up to 1.6 mm |
| Roof-light scoops (quarter round) | `scoop()` | w up to 4.6 m, h up to 2 m | π/24 | up to 9.8 mm | π/72 | up to 1.1 mm |
| Cylinders (columns, basin, posts) | `cyl()` | any | 20 to 256 segments, edge ≤ 5 cm | — | unchanged | ≤ 1.0 mm (r 0.3 m), 0.3 mm (r 4 m) |

Every curve in the model now stays within 1.6 mm of its own arc. At a 1.5 m viewing distance that is well under one pixel on a 2000 px wide, 90° view (one pixel covers about 1.5 mm there).

## What it costs

Tripling the arc steps added triangles to the roof, vault, apse, niche and scoop geometry. After merging with main (which added the office study and lower hall, and dropped this branch's invented annex), the light atlas uses 1737 of its 2048 rows. Any further subdivision needs a second page or a lower texel density on the large surfaces.

## Spiral ramp

The ramp is one continuous helicoid. It descends 4 m in one full turn, between radii 5.85 m and 8.85 m, with the slate ring of the basin at −4.03 m. Its 192 steps per turn already kept the chord error at about 1 mm, so it was not changed. The descent of 4 m per turn and the radii come from plan 87 and the photographs. They are estimates, kept as such in the inventory.

## Not done

- No photogrammetric mesh exists to compare the curves with. The project has no capture of the building, and Google Earth meshes may not be used. The radii therefore cannot be checked against the real surfaces here.
- Shading on the curved faces follows the faceted normals. The facets are now small enough that the lighting steps fall below the texel size of the light atlas (about 24 cm per texel at density 4.2).
