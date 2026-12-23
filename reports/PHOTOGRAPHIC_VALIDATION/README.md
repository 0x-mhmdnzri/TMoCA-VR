# Photographic validation

This folder is the index the brief asks for. The measurements live in the places listed below, so they are not copied here.

| What | Where | State |
|---|---|---|
| Photo against render, 4 museum views (SSIM, PSNR, LPIPS, edge chamfer, ΔE76) | ../REFERENCE_RENDER_VALIDATION/README.md and metrics-*.json | Measured on the software path. Cameras placed by hand, **not registered**, so no geometric accuracy is claimed. |
| Side-by-side sheets, edge overlays, colour-difference maps | ../BEFORE_AFTER_COMPARISONS/ (gitignored) | Local only, because they are derived from photographs whose reuse status is partly unverified (AGENT.md). |
| Mountain photographs with GPS and sun position | ../REFERENCE_IMAGE_MANIFEST.json, set `mountains` | 62 records, all reference only. Ridge-line registration against the DEM has not been done. |
| Blender Cycles references | ../BLENDER_REFERENCE_RENDERS/ | Offline renders of the study scene and the measured Tochal DEM. Not photographs, so not photographic validation. |

Acceptance from the brief that is **not met**: no reference camera has passed registration (P9), and nothing has been looked at in a headset (§26). Nothing in this folder should be read as photographic validation having passed.
