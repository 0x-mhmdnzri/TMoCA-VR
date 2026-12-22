# Reference photo against render

Produced by `pipelines/matchview.py` on 2026-12-21. Chrome ran headless on SwiftShader, so this is the software path (Lambert shading, simplified planting). The renders are at 640 px wide, with the photo's aspect ratio. The camera is the hand-placed one the comparison menu of the site uses for each photo. Lighting is clear weather at a plausible daytime; the photos carry no capture time.

Only renders and figures are kept here. The photos, side-by-side sheets, edge overlays and colour-difference maps are derived from photographs whose reuse status is partly unverified, so they stay in `reports/BEFORE_AFTER_COMPARISONS/` (gitignored).

| Photo | Build | SSIM | PSNR dB | LPIPS (AlexNet) | Edge chamfer px | Mean ΔE76 |
|---|---|---|---|---|---|---|
| 15 atrium | 1fe9629 | 0.251 | 10.96 | 0.705 | 11.16 | 24.5 |
| 15 atrium | current | 0.251 | 10.97 | 0.709 | 11.21 | 24.6 |
| 22 entrance | 1fe9629 | 0.416 | 10.68 | 0.702 | 17.44 | 26.1 |
| 22 entrance | current | 0.417 | 10.69 | 0.702 | 17.50 | 26.1 |
| 114 pool | 1fe9629 | 0.358 | 13.09 | 0.766 | 13.02 | 24.4 |
| 114 pool | current | not run | | | | |
| 9501 gallery 5 | 1fe9629 | 0.245 | 10.69 | 0.739 | 10.02 | 26.0 |
| 9501 gallery 5 | current | not run | | | | |

## What these numbers mean

- **The cameras are not registered.** The menu cameras were placed by hand, and for photo 15 the render clearly shows a different framing from the photo. An automatic search (coarse heading and field-of-view sweep, position grid, then Nelder-Mead on edge chamfer) was tried. It moved further from the true view for photos 15 and 22: it preferred views full of tree and board-mark edges. So it is off by default (`--search`). Its failed results stay only in the session's scratch notes.
- With unregistered cameras, these figures do not measure geometric error. The pixel metrics also mix in lens, exposure, season, people, exhibits and the software renderer's simplifications.
- The two builds score the same within 0.005 on every metric. That is expected. This round's changes (the lower levels, artwork frames and plaques, finer curves, sharper maps for Cinematic Ultra) are either outside these views or below 640 px detail. The table therefore **does not show an improvement**, and none is claimed.
- The runs for 114 and 9501 on the current build did not complete. One page load timed out while other renders were competing for the CPU, and the local preview server was then stopped. Rerun with the site served on port 5186: `python pipelines/matchview.py 114 9501 --tag current`.
- Photo 22 on the current build was rendered before the software shadow offset changed from 0.09 to 0.2. That change affects only the software path's sun shadows.

What would make this a real geometric check: photographs with known camera data, registered by hand-picked point pairs (corners, column edges) rather than an edge score, at the resolution of the originals.

## Hand-picked registration, photo 15 (2026-12-21): not registered

`pipelines/register.py` fits a camera to image points picked by hand (`points-15.json`). It uses six pier centre lines, seven points on the orange cap of the outer parapet and three basin corners. Model points come from `src/build.ts`. The fit uses the site's own projection: three.js YXZ rotation, no roll.

- **Best fit:** camera (17.77, 5.97, 2.56), heading 1.43, pitch −0.29, vertical FOV 57.5°, RMS 17.4 px at 960 × 640.
- **Pier line errors:** 5 to 42 px.
- **Ring errors:** mostly under 6 px, but 20 px where the ring meets the piers.
- **Mirror solution:** a second fit at (−2.63, 6.04, 17.85) scores the same.
- **Why it is rejected:** both solutions put the eye about 6 m above the upper floor (7.6 m world). No floor exists there; the photo was taken standing on the upper ring.

**Conclusion:** the modelled atrium does not fit this photograph at any physically possible camera. The pier pairs (0.52 × 1.04 m at r 4.64, either side of the axes) and the ring radius together don't reproduce what the photo shows. In the photo, the two middle piers read about 13 px wide against about 50 px for the outer ones, which suggests a different pier orientation or spacing. This is a finding about the model, not a registered camera. No camera was stored and the metrics table above is unchanged. Photos 22, 114 and 9501 were not attempted.

## Integrated GPU check

Run `python pipelines/landmarks.py` to regenerate the diagnostic point sets and poses in pnp-diagnostics.json. The solver scans vertical fields of view from 30° to 100.5° at 0.5° intervals with a centred principal point and no distortion. The candidate vector is eye x, y, z in metres, yaw and pitch in radians and vertical FOV in degrees. None was accepted as a registered camera. The computed eye offsets from the expected standing height are +5.43 m for 15, +2.30 m for 22, −1.03 m for 114 and +8.91 m for 9501. The panorama violates the pinhole assumption. Several oil-pool corners are occluded. A good reprojection of inferred points alone does not establish camera location.

Chrome reported ANGLE Metal on AMD Radeon Pro 560X. The two runs of `pipelines/matchview.py 15 22 114 9501 --gpu --skip-lpips` used the same hand-placed views before and after the combined changes through P8. Output stays in reports/comparisons/gpu.

|Photo|SSIM before|SSIM after|Mean CIE76 before|Mean CIE76 after|
|---|---:|---:|---:|---:|
|15|0.275|0.277|23.0|23.3|
|22|0.449|0.449|24.4|24.4|
|114|0.318|0.317|31.8|31.9|
|9501|0.268|0.268|22.7|22.7|

Changes are small and mixed. These comparisons cannot isolate an individual priority or show an improvement in geometric accuracy. LPIPS was omitted. The separate 4K captures use the crystal preset and winter date. Their short frame samples include transitions and concurrent work, so they are unsuitable for steady-state FPS claims.

## Standing eye diagnostics

The unconstrained solvePnP results now seed a second fit with the visitor's fixed eye height and zero roll. The loss is soft L1 with a 5 px scale. The reported RMS uses all residuals without weighting. The saved standing poses use eye coordinates, yaw and pitch in radians, and vertical FOV in degrees. Subtract 1.65 m from eye Y for a rig pose.

| Reference | RMS in pixels | Interpretation |
|---|---:|---|
| 15 | 73.52 | Ring and pool correspondences remain ambiguous |
| 22 | 10.94 | Lens reaches the lower search limit of 30° |
| 114 | 166.65 | Two inferred corners miss by over 200 pixels |
| 9501 | 141.82 | A single pinhole is a poor fit for the panorama |

None was promoted to a registered visitor camera.

## Integrated Radeon comparison

Chrome on AMD Radeon Pro 560X, High, 640 px wide, using the existing hand-placed cameras and `pipelines/matchview.py --gpu --skip-lpips`. These are aggregate comparisons with the initial main build 9cc9131. No separate per-feature comparisons or LPIPS were recorded. Model and reference are unregistered.

| Photo | SSIM before | SSIM after | Mean CIE76 before | Mean CIE76 after |
|---|---:|---:|---:|---:|
| 15 | 0.276 | 0.276 | 23.4 | 23.4 |
| 22 | 0.446 | 0.447 | 24.6 | 24.5 |
| 114 | 0.316 | 0.316 | 31.7 | 31.7 |
| 9501 | 0.266 | 0.266 | 22.7 | 22.6 |

These small changes do not establish a meaningful improvement in photo similarity.
