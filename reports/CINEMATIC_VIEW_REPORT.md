# Cinematic view, glass, water and birds

Round of 2026-12-21, branch feat/cinematic-realism. Checked on this machine's CPU renderer (Microsoft Basic Render Driver) through `?gpu`, at 800 × 450, about one frame a second. No dedicated GPU, no headset: frame times and XR behaviour are unmeasured.

| Area | What changed | Checked by |
|---|---|---|
| Glass | `MeshPhysicalMaterial`: transmission 1, IOR 1.52, 12 mm thickness, faint green attenuation, Fresnel from the IOR. The metalness trick and the edge-alpha shader are gone. Software path: tinted transparent sheet as before | still of the entrance: the lit lobby shows through the doors |
| Basin water | transmission, IOR 1.33, blue-green absorption, ripples from the scene wind in the normal; an uncharted bed under it so the refraction has something to show | still of the basin from above the rim |
| Caustics | additive moving web on the basin bed, scaled by the sun reaching the court. An approximation, not traced | same still; the first version was too strong and was halved |
| Oil pool | mirror tint raised from 0x382e26 to 0x8f8478 (a setting); render target 1024 px under Cinematic Ultra | reflection target read back: it returns the dim ceiling above the pool, about 0.2 linear |
| Birds | 30 instanced birds of four plausible species; flocking, approach, flare, perch on crown edges, hop, peck, call, take off within 4.5 m of the visitor; day and fair weather only; desktop only | 200 s fast-forward: up to 21 of 30 perched at once, all leave again; close still of a bird in flight |
| Grade | vignetting, lateral colour, grain in the final pass; no depth-of-field blur | stills of every shot |
| Cinematic view | six shots, fades, bars, Space to hold | every shot rendered; three first placements were inside walls and were moved |

Not done or not verified: branches do not bend when a bird lands; perched birds inside dense crowns can be hidden; the basin water reads dark when the basin is in shadow; caustics do not reach the walls; the light atlas was not rebaked (no charted geometry changed: the basin bed uses an uncharted material). Bird species, numbers, water depth and tint, glass tint and the oil tint are settings, not observations.

## Integrated route

Two additional shots follow the 7.4 m spiral and the first generated bird perch. When there is no detailed perch the latter falls back to a garden view. A bird is not guaranteed in all weather. Space stops the animation loop before weather, exposure and shader time advance. A destination jump exits the film without changing its target. Standard walking keeps the separate lens checkbox off by default.

## Private study cut

The final perch camera faces the outer edge of a generated crown. At the cut the flock cues an approach by the hooded crow, with visitor disturbance disabled for this virtual camera. Leaves still partly hide the landed bird. The oil shot looks over the rail. These cameras are authored and unregistered.

The private cut uses seven two-second excerpts of the WebGL sequence and three 1280 × 720 Cycles studies. The garden close-up was recaptured after moving the camera out of the foliage. The other six clips precede the last ridge shading adjustment. A filtered synthetic noise bed stands in for ambience. There is no field recording or narration. The local FFmpeg encode has H.264 video, AAC audio, 888 frames at 24 fps and a duration of 37 seconds. Credits come from the asset licence registry and public/geography.txt. The registry records unresolved terms. The cut stays private.

The optional desktop lens weights its blur disc by view depth to limit foreground colour leaking onto distant surfaces. Focus uses centre depth. The separate film grade and ordinary exploration keep their existing paths.

## Revised private cut

The recording script now selects High explicitly and checks that the flock is enabled during the garden close-up. The default Adaptive mode on the test Radeon disables the flock. Seven real-time clips were captured again at 1280 × 720. The landing was recaptured after checking foliage clearance and outdoor lighting. Three existing Cycles study frames, the generated audio bed and registry credits are retained. FFprobe reports H.264 video with 888 frames over 37 seconds and AAC audio. The output is local at `reports/BEFORE_AFTER_COMPARISONS/film-realism/TMoCA-private.mp4`. Rights remain unresolved.

## Motion check

Chrome on Radeon Pro 560X, Adaptive, 1920 × 1080 viewport, 60 intervals per stop after warm-up. The internal resolution changed during the run. Concurrent browser checks and film processing may affect these results. The 60 FPS target was missed. No headset was tested.

| Stop | Mean FPS | Slowest frame in ms |
|---|---:|---:|
| Entrance | 24.48 | 161.1 |
| Atrium | 22.31 | 51.7 |
| Garden | 23.45 | 48.5 |
| Gallery 5 | 18.50 | 61.8 |

Across all samples the rate was 21.93 FPS. Raw timings are in `reports/BEFORE_AFTER_COMPARISONS/native-final/walk.json`.
