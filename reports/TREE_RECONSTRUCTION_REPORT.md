# Trees
src/trees.ts grows each tree from a trunk through limbs, boughs and twigs, with bark from a CC0 scan and leaf cards that bend along their middle. No purchased or downloaded tree model is used (TREE_ASSET_PROVENANCE.json).

| Kind | Evidence | In the scene |
|---|---|---|
| Plane | flaking trunks and leaves in Laleh Park; trees at the kerb of Kargar Street; bare planes with a few brown leaves at the entrance in winter | forecourt, both pavements, park |
| Pine, species open | rows with bare trunks in the sculpture garden | eastern lawn, park |
| Broadleaf, species open | dense low crowns in the sculpture garden | court planters, lawn, park |
| Clipped balls and hedge | garden and street photographs | forecourt, planters, street fence |

**Every position is invented**, as are heights and the share of kinds. VEGETATION_INVENTORY.json counts them by zone.

- Leaves let light through: yellower than the light they reflect, strongest towards the sun.
- Wind bends trunk, limbs and twigs at different rates and follows the reported wind.
- Leaves turn and fall between October and January and return in April. The dates are estimates.
- Near 26 m the full tree is drawn, to 78 m a lighter one, beyond that a picture of the same tree on crossed cards. Plants behind the viewer are skipped except when shadows are drawn.
- Without a GPU the lighter tree reaches 20 m and wind stands still.

Still visible: cards can be told apart at arm's length; the change between levels is a jump; trees repeat from eight base shapes. Pine crowns in photographs are fuller and start lower than these.

Detailed desktop profiles now add folded, two-sided leaf geometry at generated deciduous tips within 3 m of the trunk. Its coverage fades to zero at 5 m. These leaves share the seasonal and wind animation of the cards. Existing cards still provide most crown volume. A procedural subset of lawn tufts uses three radial clover leaflets. Plant distribution and species are approximations.

Detailed desktop profiles request a sun shadow refresh at most eight times per second for wind alone, outdoors in daylight. Previously the wind advanced without requesting a refresh under a fixed sun. This adds shadow draws when the view is stationary.

## Laleh Park

The planting now follows the available OpenStreetMap park polygon beyond the former 295 m cutoff. A raster mask excludes mapped paths and buildings, then a seeded spatial field and variable trunk spacing produce groves, clearings and groups of saplings. The existing museum garden, collision obstacles and designated bird perches are separate. The surrounding park is scenery. Tree locations, sizes and species are inferred.

The desktop run of `python tests/park.py park-dense` counted 5,960 park plants including 1,789 smaller broadleaf plants. Of the total, 2,825 were within 295 m of the museum origin. SwiftShader counted 5,945 with the lower-resolution exclusion mask. These are generated instances, not a park census. Beyond the local ground mesh, trees depend on the external terrain grids. When these files are missing, unsupported trees are omitted.

Desktop uses three seasonal crown portraits per tree type at distance and a soft canopy projection on grass and paths. The projection assumes a representative crown height of 7 m. Software uses a single portrait per type and omits the projection. These approximations can be visible from overhead. No changes were made to static museum geometry, lamps or the light atlas.

### Denser canopy

The later `park-canopy` desktop capture supersedes the `park-dense` counts. The same polygon now contains 14,251 generated plants, including 5,479 understory specimens. There are 6,863 within 295 m. Smaller trunk clearances and broader, taller crowns allow a continuous canopy over much of the park while keeping the mapped path and building exclusions. The four browser checks cover the summer museum view, canopy, ground edge and winter museum view. These counts describe the visualization only.

### Twelvefold planting

The park-12x desktop run counted 171,012 park trees and saplings, exactly 12 times the previous 14,251. The 156,761 additional instances occupy shuffled sites inside the same exclusion mask. Of all park plants, 129,664 have scale below 0.52. This is an artistic density setting. The new growth uses seasonal portraits in spatial batches with progressively fewer small plants drawn at distance. The total is a population count, not the number drawn in each frame. The four camera checks passed. Frame rate was not measured.
