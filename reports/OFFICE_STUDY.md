# Office study

The [floor plan reproduced on page 6](https://anthropologyandculture.com/wp-content/uploads/2020/06/خاطره-جمعی-و-شهر.pdf#page=6) credits M. Salehi. Its bilingual legend identifies functions. It does not establish a three-storey sequence of administrative rooms. The local dataset contains public atrium views 0015, 0066, 0097 and 0099, the foot of the ramp in 0114, plan 0087 and site 6048. No verified room-by-room office survey was found. The entrance at the lower return hall, the new stair and every room assignment are conjectural. The model is unsuitable for wayfinding on site.

| Study floor | Model elevation in metres | Functions in legend order used by the scene |
|---|---:|---|
| B1 | −7.4 | 8 director, 6 deputy, 15 administration, 13 public relations, 14 international, 16 arts secretariat |
| B2 | −10.8 | 17 research, 19 graphic design, 18 film department, 24 art specialist, 23 reading, 22 book storage |
| B3 | −14.2 | 7 IT, 9 telephone, 12 security, 21 services, 10 facilities, 11 break room |

The user's three levels are below the existing −4 m landing. Each proposed 300° flight spans 20 rises of 170 mm. Cabinetry, desk configurations, bilingual signs, finishes and lights are illustrative. No office photographs or Google Earth imagery were copied into the scene. [Google's usage guidance](https://about.google/brand-resource-center/products-and-services/geo-guidelines/) excludes using Earth output for 3D reconstruction.

The public atrium retains the previous radius estimates. Its ramp now has 320 segments with continuous cylindrical UVs and radial normals on the curved walls. Each quarter-ellipse light scoop has 48 segments. Photographs indicate a warm handrail, dark flooring and skylight illumination. Camera intrinsics, exposure, capture times, fixture photometry and exact curves remain unknown. The twelve transport channels are recomputed for the changed geometry. The concrete diffuse bounce uses the earlier average reflectance, approximated by a gain on the final scanned map.

The 4K base colour, tangent-space OpenGL normal and roughness sets in public/interior are [Concrete Wall 009](https://polyhaven.com/a/concrete_wall_009), [White Plaster 02](https://polyhaven.com/a/white_plaster_02) and [Wood Table 001](https://polyhaven.com/a/wood_table_001), from [Poly Haven under CC0](https://polyhaven.com/license). They are material analogues. Source files follow https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/{asset}/{asset}_{diff,nor_gl,rough}_4k.jpg.

The wall label ID uses the gallery, position and facing of its frame. Moving a frame requires migrating its ID. Files exported by the editor include the image bytes and should be treated as private. The source image is available in the zoom view. The in-scene rendition is fitted to the frame with a neutral mat.

## Lower junction revision

The [architect's project description](https://kamrandiba.com/projects/tehran-museum-of-contemporary-art/) establishes that the gallery circuit reaches the lower hall. The [view across the pool](https://saharchitects.lu/2019/05/27/iconic-tehran-museum-of-contemporary-art/) and local photograph 0114 show an opening in the curved parapet, with a cord and a small plinth at the viewing edge. [Additional references](LOWER_HALL_REFERENCES.json) record the comparison set. The site photos were inspected separately from the rendered scene.

Three departures were specified by the visitor. The shared landing, signed wayfinding, the widening under the upper ramp, the office connection and the cinema passage with 24 steps are model decisions. No photograph reviewed establishes the exact bearing or length of all three passages. The pool remains protected. The cinema connection is a proposed route into the existing auditorium. For validation run tests/lower.py against Vite and tests/routes.mjs after updating the collision data.
