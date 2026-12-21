# Geometry accuracy
No survey exists, so absolute error is unknown. Scale comes from plan 87 at 8.8 px per metre, read from its scale bar.

## Entrance, solved from photographs
Assume the front is 11.8 m wide (plan). Its pixel width gives the scale at the front; the spread of the side scoops gives the camera distance.

| Photo | Distance | Centre scoop width | Top above ground |
|---|---|---|---|
| 0019 | 16.7 m | 4.66 m | 12.8 m |
| 0024 | 15.2 m | 4.56 m | 13.0 m |
| 0057 | 11.3 m | 4.53 m | 13.2 m |
| Model | - | 4.60 m | 12.6 m |

Photo 0012 was held out. Scaled by the 6.2 m opening, the centre scoop should appear 1.62 m wide at the front plane; it measures 1.59 m, 2 percent less. Pixel positions were read by hand, about 3 px either way.

The front is 4.3 m high. Width ratios in 0019 give 4.2 m; people in 0069, taken as 1.72 m, give 3.9 m at least.

## Photo against render (2026-12-21)
SSIM, PSNR, LPIPS, edge chamfer and colour difference are now computed for four photos from the comparison cameras (reports/REFERENCE_RENDER_VALIDATION/README.md). Those cameras are not registered, and an automatic edge-based search failed to register them. So the figures describe framing, lens, light and season as much as the model. They are not a geometric error. Reprojection error remains uncomputed, because no calibrated pose exists.

## Curves
Chord error of every curved element is in reports/CURVATURE_VALIDATION_REPORT.md: at most 1.6 mm from the model's own arcs since this round. The arcs themselves are estimates from plan 87.

## Interpretive geometry
The lower office levels are invented (reports/LOWER_LEVEL_RECONSTRUCTION_REPORT.md) and carry no accuracy at all.
