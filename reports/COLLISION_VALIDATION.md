# Collision
tests/routes.mjs walks 29 routes with the same movement code as the app, against 534 wall lines and 178 obstacles exported from the browser. All 29 reach their end. Raw result: routes.json.

| Covered | Routes |
|---|---|
| Galleries 2 to 9 in sequence, and back | one route down from 2 to 9, the guided walk up from 9 to 2 |
| Every arm, alcove and rounded end of galleries 2, 3, 4, 5, 6, 8 and 9 | there and back |
| Atrium ramp from the entrance level to the lower hall | down |
| Court, both sides of the basin, gallery 5 door | both directions |
| Cafe door, restaurant terrace, library, bookshop, cinema | through each opening |
| 18 destinations of the menu | standing room and a floor |

The entrance doors are treated as open there. tests/test.py walks through them in the browser, with the real opening.

Not covered: every point of every wall, two visitors, tracked movement in a headset. Walking physically through a virtual wall in VR is possible by design; the app never moves the head.
