# Exterior light

> Historical local study. For the integrated runtime see [the current lighting report](ARCHITECTURAL_LIGHTING_REPORT.md).

SOLAR_LIGHTING_CONFIGURATION.json defines one afternoon scenario. Local solar time includes the longitude offset and equation of time. Declination and hour angle drive a shared world vector. A single orthographic shadow map now spans the gallery circuit. Its wider coverage reduces texel density. Static shadow updates omit leaf movement. Hardware reflections sample the same sky through PMREM. The software fallback uses Lambert shading.

## Cycles revision

Context buildings receive directional and hemispheric light. The city is excluded from shadow casting to bound cost. Missing contact and canopy shadows are visible from the air. The main museum retains its directional map.
