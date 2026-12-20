# Exterior and light, 20 December 2026
Builds on commit 314281e (mapped quarter, Alborz skyline, terrain, rounded pillars, coffers), which is kept.

- Map alignment and the direction of north corrected.
- Street with lanes, markings, rail, kerbs, slabs, tactile strip, hedge and fence.
- Branching trees, hedges and shrubs replace cylinders, card crowns and balls; blades of grass near the visitor.
- Buildings nearby have recessed windows, parapets and balconies.
- One state for time, weather, sky and lamps replaces the fixed afternoon.
- The light bake holds twelve sources apart; light.webp is replaced by light-a, light-b and light-hue.
- Lamps are small aimed heads; the painted glow behind pictures is gone.
- Close-range views for judging materials are in the menu.
- src/park.ts was removed; its planting is now made by src/trees.ts.
- Fixed: several surface shaders were silently shared between materials.

No people, crowds or vehicles were added.
