# Lower levels: interpretive reconstruction

**Classification: INTERPRETIVE_ARCHITECTURE.** Everything in this report is invented. None of it is a reconstruction of documented space.

## Evidence searched

The project's photographs (235 in `../TMoCA/index.csv` plus this round's Commons and Openverse hits) and the public sources that pipeline reached show no plan, section, photograph or text describing office, archive or staff levels below the galleries. Plan 87, the only floor plan used, covers the public galleries, the court and the garden. So the existence, place, depth, size and use of any lower office level are **unknown**. The registry keeps those values as `null` for the real building.

What follows is what the project owner asked for: plausible levels, built so they can never be mistaken for the real ones.

## What was built (`src/annex.ts`)

| Item | Value in the model | Basis |
|---|---|---|
| Access | a door in the north wall of Gallery 9, x −15.85 to −14.75 m, 1.1 m wide, head at −1.85 m | invented; one artwork slot there (former G9-12) was removed to free the wall |
| Stair lobby | floor at −4.0 m, the Gallery 9 floor | the floor height is from the existing model, the lobby is invented |
| Levels | −1 at −7.6 m, −2 at −11.2 m, −3 at −14.8 m; 3.6 m floor to floor, 3.0 m clear under suspended ceilings | invented; 3.6 m matches the module of the galleries |
| Stair | dog-leg, two flights of 12 risers of 0.15 m per level, half landing at the north; oak handrail on steel balusters, well guard in the lobby | invented, sized for a comfortable walk (0.15 m risers, 0.30 m treads) |
| Plate | x −34 to −13.8 m, z −20 to 0 m (about 20 × 20 m) under galleries 9 and 8, corridor z −8.2 to −5.8 m | invented; placed where no other modelled volume is below ground |
| Level −1 | open-plan office, two offices, meeting room with glass front, copy room, kitchen | invented |
| Level −2 | reading room with glass front, closed stacks, meeting room, two offices, kitchen | invented |
| Level −3 | conference room, lounge, quiet room, workshop, two offices, kitchen | invented |
| Materials | board-marked concrete shell, white plaster partitions, glass partitions, oak, grey stone corridor, carpet | the building's own palette; no claim that real offices look like this |
| Lighting | recessed downlights in the ceiling grid, baked with the rest of the building (579 lamps in the bake, of which the annex adds the new ones) | settings, not measurements |

## Keeping it apart

- Each level and the stair are separate groups with `userData.interpretive=true`. Inspection mode "geometry confidence" colours them as interpretive.
- The menu switch "Interpretive lower levels" (on by default, as asked) hides them. It then closes the doorway with a door leaf and moves a visitor who is inside back to Gallery 9.
- The location label reads "(interpretive)" on every level. A notice on each corridor wall says the layout is invented because the museum's office plan is not public.
- The rooms hold no names, nameplates, documents, screens with content, badges, access control, cameras or anything else about real staff or real security. Books are untitled coloured volumes. No people are placed.
- Terrain triangles above the plate (x −40 to −10, z −21 to 1) were removed, because the ground surface at −4.3 m cut through the stairwell. It lay under Gallery 9 and the court, where no visitor sees it.

## Light probes

In the first bake, the probe of level −3 read a sky term of 0.135, against 0.001 to 0.004 on the other levels. The cause was the underside of the level −3 slab, which faces into empty ground and so "sees" sky in the trace. Visitors never see that face. `pipelines/light.py mix` now skips downward faces below the floor for the annex probes only, which gives 0.0013. The gallery probes keep their old definition, because their exposure was tuned on it.

## Checked

- Walking: from Gallery 9 through the door, down both flights to each level, into the corridors and rooms, and back up (`annexwalk.py` in the session scratch, playwright, software renderer). The toggle-off return was tested too.
- Collision: the partitions, glass fronts, shaft walls and door jambs are wall lines. The glass fronts have full-height lines, so you cannot walk through them.

## Limits

- The whole layer is fiction. It must not be described as the museum's offices.
- With no GPU on the build machine, it was viewed only through the software renderer.
