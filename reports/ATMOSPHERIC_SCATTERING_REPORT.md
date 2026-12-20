# Atmosphere
Rayleigh and Mie scattering with ozone absorption, plus the isotropic estimate of repeated scattering published by Hillaire (2020). The integral runs on the processor into a 32 by 48 table of angle from the sun and height above the horizon. Tables are made every 2° of sun height for four levels of haze, in a worker so that the picture does not stop, and blended in between.

It replaces the Three.js Sky shader with its fixed afternoon. Haze uses the aerosol optical depth of the air-quality service when that is available. Fog colour is the mean of the table near the horizon; fog distance follows the reported visibility, up to the edge of the model at 332 m.

Simplified: one aerosol type, no spectral rendering, a flat urban ground of 20 % reflectance, and four haze levels with the nearest one chosen. Absolute sky brightness was not compared with measurements.
