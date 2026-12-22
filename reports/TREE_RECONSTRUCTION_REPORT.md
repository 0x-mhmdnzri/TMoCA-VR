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
