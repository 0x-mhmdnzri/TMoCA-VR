# Indirect light
pipelines/light.py traces 96 rays per texel and six diffuse bounces once, and stores how much light reaches each surface from each source separately: sky, glazing, wide heads, heads on works, outside lamps and seven sun directions. Light adds up, so any hour is a weighted sum of the twelve pages. src/relight.ts does that sum on the GPU into one half-float map. The colour picked up by bouncing is stored once, from a white mix.

Why this way: it is exact for the stored sources, costs nothing per frame and works on machines without a GPU. Ray tracing in real time is not available to web browsers and headsets.

Approximations: one hue page for all sources; seven sun directions; moving doors and changing leaves do not affect it; trees are stand-in cards; diffuse bounces only; about four texels per metre. Reflections use the sky map, weakened where the room is dark, because there are no local probes.
