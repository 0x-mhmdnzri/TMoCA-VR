# realistic.md — the twelve techniques

Date: 2026-12-27. Machine: no GPU, Chrome with SwiftShader. Stills are Cinematic Ultra with the desktop shader paths forced
(`?gpu&inspect`), 960×540, 22 September 2026, clear weather (`tests/realism_ab.py`). The stills and side-by-side pairs are kept locally in
`reports/BEFORE_AFTER_COMPARISONS/realism-12/` (gitignored, like the other comparison renders). No real GPU or headset was available, so
nothing here measures GPU time, frame rate on hardware, or WebXR comfort.

Status words: **done** means implemented, built, and looked at in the stills. **Existing** means it was already in the project and was
checked, not rebuilt. **Skipped** means it was not done, and the reason is given.

| # | Technique | Status | What changed |
|---|---|---|---|
| 1 | Procedural noise | done | Rubble (`pipelines/textures.py`): tool striations, chipped arrises and weathering streaks, from a separate random stream, with the tile mean kept (BGR 125.8/158.0/183.7 before and after). Lawn: an extra tuft octave, mean unchanged. Sett and paving files are byte-identical. |
| 2 | Normal maps | done | New copper panel normal map. Stone, concrete, sett, paving and lawn already had them. |
| 3 | Roughness maps | done | New copper patina roughness map (bare oxidised metal between rougher patina). The others already existed. |
| 4 | Ambient occlusion | done | Cavity AO maps generated from each material's height field (`cavity()` in textures.py): rubble, sett, paving, lawn and copper. three.js applies `aoMap` to indirect light only, so the live sun is not darkened twice. Rubble is at intensity 0.45: at 1, the first court still outlined every stone in shade. Off on the software path. New `ambient occlusion` mode in `?inspect`. |
| 5 | Contact-hardening shadows | done | PCSS on Cinematic Ultra (`src/render.ts`): a 16-tap blocker search and a 24-tap Vogel filter. The penumbra is blocker–receiver distance × tan 0.53° (the sun's angular diameter), converted to shadow-map texels. Other profiles keep the stock PCF soft branch. See the correction below. |
| 6 | Subsurface scattering | done (foliage) / skipped (scoops) | Close-range leaves gained the light-through-the-leaf term that the crown cards and grass already had. The scoop glazing is opaque, reflective dark glass in the model, so a translucency term there would be unphysical. Skipped. |
| 7 | Planar reflection | done | A `Reflector` over the court basin, weighted by water's Fresnel reflectance (Schlick, F0 0.02), with wind-ripple slope. Cinematic Ultra only, and only within 38 m of the basin. The atrium oil pool already had one. |
| 8 | Caustics | existing, extended | The pool caustics already existed. Dispersion added: each channel is refracted with its own index of refraction (1.331 / 1.333 / 1.338). |
| 9 | Rim / Fresnel edges | done | `rim()` in `src/build.ts` adds a Fresnel-shaped share of the light already arriving (sky and baked bounce) on rubble 0.35, concrete 0.3, copper 0.45 and zinc 0.45. It fades in recesses and at night instead of glowing on its own. Off on software. |
| 10 | Atmospheric haze | existing | Sky-coloured linear fog from 54 m, plus the volumetric march in `src/volume.ts`. Checked in the stills; not changed. |
| 11 | Emissive bloom | done | Bloom now has a threshold with a soft knee (luminance 0.8 to 1.6), so only highlights feed it. Gain 0.1, added to the image instead of the previous 1.7 % mix over everything. |
| 12 | ACES filmic | existing | ACESFilmic tone mapping with per-room exposure and eye adaptation (`src/main.ts`). Checked, unchanged. |

## Material identity: zinc, not copper

realistic.md speaks of "copper windcatcher scoops". The scoop roofs in this model are **zinc**, and that was not changed: it is the
material recorded for them, and the brief does not override geometry or material records. Copper exists in the model on smaller
elements, which previously used a flat material. Those now use the new copper maps (techniques 2, 3 and 4). The rim term (9) is on both
metals.

## Correction found in the stills

The first "after" capture showed three problems, which were then fixed:

- **PCSS too soft.** The tree shadows on the garden lawn lost their dapples, and the sun patches under the atrium skylight washed out.
  The shader used the full penumbra width as the radius of its sampling disc, which doubled the blur. Now the radius is half the width.
- **Rubble AO too strong.** It drew a dark network around every stone on shaded court walls. Intensity went from 1 to 0.45.
- **Bloom gain too high.** It left a halo on the sunlit scoop glazing at the entry. Gain went from 0.18 to 0.1.

The second capture (`after2`, see below) was taken with these fixes.

## Baked light

Two changes touched the static lighting: the railing geometry (three uprights per half instead of four, and heavier members, from
photo 0019) and the lantern-post vertex colour. The bake sequence was rerun against a local build (`pipelines/light.py trace`, 96 spp,
6 bounces, 4,139 s on this machine). Then `tests/check_light.py` was run (0 % sky below on every page), followed by
`pipelines/inventory.py` and `pipelines/registers.py`. The material library now lists 206 materials instead of 209, because the copper
elements share one material. The light settings remain settings, not measurements.

## Cost

Not measured on a GPU. The SwiftShader capture times are not usable as a cost measure, because other jobs ran at the same time.
What can be said from the code:

- **PCSS:** 40 shadow-map taps per shaded fragment, against 9 for PCF soft. Cinematic Ultra only.
- **Basin reflector:** one extra scene render at 1024², only near the court on Ultra.
- **AO:** one texture fetch per affected material.
- **Rim:** a few ALU operations.
- **Dispersion:** triples the caustic pattern evaluation, on pool floor fragments only.

## Stills

Mean absolute difference per channel, first capture against before (0–255): entry 4.2, pool 1.6, garden 3.3, atrium 1.4, court 2.9.
The first capture still used the old light bake. The re-bake is in `after2`. They show where the image changed, not whether it improved.
That judgement was made by eye, and it led to the corrections above.

Second capture (`after2`: corrections plus the new bake) against before: entry 3.6, pool 2.1, garden 2.7, court 2.0. The atrium view
was not recaptured. The pairs `pair-entry/pool/garden/court.jpg` now show before on the left and `after2` on the right; `pair-1.jpg`
still shows the first capture. Seen by eye:

- **Garden:** the lawn shadows keep their dapples, with a soft edge that widens away from the trunk.
- **Court:** the rubble walls show contact shading in the joints, without the dark outline.
- **Pool:** the sun patches on the floor stay crisp, and the concrete gains AO and rim shading.
- **Entry:** a soft bloom remains around the sunlit scoop glazing. It is the thresholded bloom acting on the brightest highlight in
  the frame, at the reduced gain, and is left as is.

`tests/test.py`, `tests/day.py` and `tests/volume.py` were run against the same build and passed.
