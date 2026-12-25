# Camera recovery from the reference photographs (COLMAP)

Round of 24 December 2026, method 1 of the image-to-3D plan: recover the cameras of existing photographs with Structure-from-Motion. pycolmap 4.2.1, CPU SIFT, exhaustive matching, incremental mapping. The photographs come from `../TMoCA` and are only read. They are never used as textures. Image links, the database and the reconstruction stay in `masters/sfm/` (gitignored). The JSON files here contain no image content.

| File | Content |
|---|---|
| `pipelines/sfm.py exterior\|atrium` | Selection from index.csv, near-duplicate removal, COLMAP run, summary |
| `exterior.json`, `atrium.json` | Registered photos, solved focal length and field of view, pose, verified pairs, timings |
| `exterior-landmarks.json` | Corners marked by eye on grid overlays (2–5 px), and the excluded photo with the reason |
| `pipelines/sfm_measure.py` | Triangulation of the marks, bundle adjustment with the marks as extra tracks, comparison with build.ts |
| `exterior-measure.json` | Result of the last run |
| `pipelines/sfm.py folder <dir> <name>` | Any folder of photos (field capture, new Commons files): EXIF orientation, one shared camera per device and lens, focal prior from EXIF, `--calibration`, `--trust-exif` |
| `pipelines/calibrate.py` | Checkerboard intrinsics (OpenCV) for `--calibration`; `--compare` for first against last; `--selftest` |
| `pipelines/sfm_scale.py` | Metric scale from tape or laser lengths between marked points, each length predicted by the others |
| `pipelines/sfm_geom.py` | Shared projection and triangulation (lens distortion removed) |
| `commons-2026-12-25*.json` | Folder-mode test on the 10 new Commons photos |

## Entrance and facade: 37 photos

- **Registration.** One model with 10 photos registered: 0001, 0011, 0012, 0019, 0022, 0023, 0025, 0057, 0060 and 0069. It holds 821 points with a mean reprojection error of 0.85 px and a mean track length of 3.8. Photos 0011, 0060 and 0069 came out with impossible focal lengths (1–162° across), so they are not used. The other 26 did not register. They were not examined one by one.
- **Fixes needed on the way:**
  - The first run solved 0022–0024 with fields of view near 0°. Photos 0023 and 0024 are almost the same image (correlation 0.976), so they gave no baseline. Near-duplicates above 0.95 are now dropped.
  - A free radial distortion term ran away on these small web images, so the camera model is now pinhole.
  - Only 3 of the 37 photos carry focal-length EXIF.
- **Excluded from measurement: 0012.** Every pair of views that includes it misses the scoop corner by 200–2,000 px; the other five photos agree within about 30 px. Its verticals are parallel although the camera looks up, so it was probably perspective-corrected or cropped. It is no longer a plain pinhole image.

### Scale-free proportions (corners triangulated from 0001, 0019, 0022, 0025 and 0057)

| Proportion | Photos | Model (build.ts) |
|---|---|---|
| Opening width / front width | 0.542–0.545 | 0.525 (6.2 / 11.8) |
| Opening height / opening width | 0.499–0.504 | 0.500 (3.1 / 6.2) |
| Front height / front width | 0.353–0.355 | 0.364 (4.3 / 11.8) |

The ranges cover all solver variants tried: COLMAP cameras alone, bundle adjustment with and without a robust loss, and fixed gauge. Facade corners reproject within 0.3–9 px.

If the front is 11.8 m wide, the photos give an opening of about 6.4 × 3.2 m and a front height of 4.17 m. The model has 6.2 × 3.1 m and 4.3 m. These differences of about 3 % are close to what the marking precision allows, so the model was **not** changed. The 11.8 m width itself still comes from plan 87 and is not a measurement.

### Scoop depth and height: not determined

The scoop facing the entrance sits about 17 m behind the facade in the model. Its corners did not triangulate consistently: reprojection errors stayed at 30–40 px after adjustment. Across solver variants its depth ranged from 7.9 to 27 m and its width from 2.8 to 10.9 m, and the bundle adjustment did not converge within 400 function evaluations. The registered photos all stand on the forecourt axis, within a narrow cone, and almost every SIFT point lies near the facade. With an unknown focal length per photo, this leaves distance and focal length poorly separated for anything far behind the facade. Some photos are probably also corrected for perspective. **No value is reported for the scoop, and the model is unchanged.**

## Atrium: 32 photos (atrium plus light scoops and passages)

Nothing registered. Only 12 pairs passed geometric verification, the best with 313 inliers. No pair met even the lowered threshold for starting a model (50 inliers, 8°). The causes are white plaster, changing exhibitions between photos, and wide angles from few positions. Adding the 12 scoop and passage photos did not help.

## What would make the measurement work

1. **Photos off the axis.** Views of the entrance from 30–60° to either side of the forecourt, with the scoops in frame, would give the depth that is missing. The Commons collection has none that registered. A further Commons search on 25 December 2026 (museum categories, monument ID 7068, name searches) found 10 photos not yet in the dataset; none shows the entrance off axis.
2. **Photos with known optics.** Original files with EXIF focal length, uncorrected and uncropped.
3. **A planned capture on site** (method 3 of the plan; shot list, settings and acceptance criteria in [FIELD_CAPTURE_PLAN.md](FIELD_CAPTURE_PLAN.md), in Persian). Roughly 100 photos or a video walk around the entrance, the forecourt and the atrium with one phone. This would fix both the focal-length ambiguity and the atrium. A LiDAR phone could add metric scale.

Until then, the only new evidence is the facade proportions. They agree with the model within about 3 %.

## Tools for the field capture (25 December 2026)

The processing steps of [FIELD_CAPTURE_PLAN.md](FIELD_CAPTURE_PLAN.md) §10 now exist. Each was run as described here.

**Calibration (`calibrate.py --selftest`).** 16 synthetic checkerboard views were rendered with a known camera: fx 1650 px, principal point (1012, 744), k1 −0.08, k2 0.03.
- Recovered: fx within 0.03 %, principal point within 1.4 px, k1 within 0.002, RMS 0.13 px.
- The same views written as PNG files and calibrated through the normal folder path give the same fx.
- No real checkerboard photos exist yet.

**Folder mode on the 10 new Commons photos** (`masters/sfm-input/commons-2026-12-25`, credits and licences in its `sources.json`; none shows the entrance off axis):
- **Guided matching crash.** Guided matching crashed pycolmap 4.2.1 twice on these full-size photos; plain matching did not. Folder mode therefore matches without guidance. Dataset mode is unchanged.
- **Free focal (`commons-2026-12-25.json`).** Three garden photos from one phone (SM-A315F, 4.6 mm, EXIF orientation 6) registered with 108 points. Their shared focal length ran from the EXIF 2,534 px to 24,822 px (4° across), with radial k = 22.9. The three stand close together, so a free focal length is poorly constrained. Such a camera is now marked not plausible: its focal length moved more than 25 % from its start.
- **`--trust-exif` (`commons-2026-12-25-exif.json`).** Three photos without a 35 mm-equivalent focal length were left out. The same three garden photos registered with the focal length fixed at 2,534 px (39° across): 80 points, 1.35 px mean error, 16–28° between viewing directions. This is a plausible small model of the garden side. It measures nothing on the entrance.
- **`--calibration`.** Run with a stand-in file whose values equal the EXIF focal length. This is a code-path test only, and its report was deleted. The camera took the OPENCV intrinsics, the solver kept them fixed, and the same three photos registered (78 points, 1.36 px).
- **Dataset mode after the refactor.** `sfm.py atrium` ran again with the same 32 photos and the same 12 verified pairs. RANSAC gives slightly different inlier counts per run (for example 193 against 186), and this run kept a two-photo model with 17 points. That is no usable reconstruction, so the committed `atrium.json` from the documented run was kept.

**Scale (`sfm_scale.py`).** Run on the entrance model with the landmark corners:
- **Model dimensions (kind "model").** Front width 11.8 m, opening 6.2 × 3.1 m. Predicted from each other, the lengths miss by −0.6 %, +2.7 % and −2.0 %. The plan's 1 % rule would reject this scale, which matches the ~3 % found earlier.
- **Synthetic lengths (model units × 40, kind "measured").** These were accepted with zero error. Making one of them 2 % longer led to rejection.
- `sfm_measure.py` was rerun after moving its triangulation into `sfm_geom.py`. Its output file is byte-identical.
