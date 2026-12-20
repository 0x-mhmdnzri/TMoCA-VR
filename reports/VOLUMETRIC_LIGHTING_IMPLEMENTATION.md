# Light in the air
src/volume.ts marches each line of sight at half resolution, 14 steps on High and 24 above it. Every step asks the sun's shadow map whether it is lit and adds the ten nearest lamps by their own cone and the square of the distance. Extinction follows Beer-Lambert, direction follows Henyey-Greenstein. There are no cone meshes or painted shafts. A weak bloom (4.5 %) and the tone curve follow in the same pass.

**Style, not measurement:** the filtered air of a museum shows no beams. The model uses a thin dust (.008 per metre) and multiplies beams by three indoors. Outdoors the density follows the day's haze.

Limits:
- Lamps in the air are cut at the walls of their room, not by columns or people-sized objects.
- It runs only on a desktop with a GPU in High, Ultra and Cinematic. Headsets, Balanced and lower, and machines without a GPU do not have it.
- It was tested by running the GPU path on a software rasterizer (volumetric-check.json). Its speed on a real GPU is unknown.
