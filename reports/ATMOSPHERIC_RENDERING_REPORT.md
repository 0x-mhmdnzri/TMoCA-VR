# Atmosphere

> Superseded on 20 December 2026 by [the present light system](ENVIRONMENT_LIGHTING_ARCHITECTURE.md). Kept as history.

Three Sky supplies Rayleigh and Mie scattering. The shared solar direction also lights the cloud samples and shadows. Fog starts at 60 nominal metres and ends at 205 m. This intentionally hides the finite edge of the model. The fixed haze is a visual approximation and lacks measured aerosol or weather inputs.

## Cycles revision

Fog now runs from 54 to 332 m to retain street and park depth. Beyond it, the sky samples terrain slope and distance. The model still lacks measured atmospheric extinction and weather tracking.
