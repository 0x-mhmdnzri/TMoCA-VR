# Light, sky and weather: how it fits together

One state object in src/environment.ts holds Tehran time, sun, moon, weather and lamp levels. Everything that shines, reflects or casts a shadow reads it.

| File | Job |
|---|---|
| src/astro.ts | sun, moon, star orientation, rise and set, Tehran civil time |
| src/atmosphere.ts, src/sky.worker.ts | scattering tables for sun height and haze |
| src/weather.ts | Open-Meteo adapter, cache, retries, manual presets |
| src/environment.ts | the state, night compression, exposure, opening hours |
| src/daylight.ts | sky dome, clouds, moon disc, stars, Alborz skyline |
| pipelines/light.py, src/relight.ts | twelve baked light pages and their sum on the GPU |
| src/fixtures.ts | the one list of lamps |
| src/volume.ts | light in the air, bloom, tone curve (desktop with a GPU) |
| src/nature.ts | wind, season, wet and snowy ground |
| src/controls.ts | menu |

## What is simulated and what is a setting
Positions of sun, moon and stars are computed and checked (ASTRONOMICAL_ACCURACY_REPORT.md). Sky colour comes from a scattering model. Light levels are display units, **not lux**. Lamp strength, opening hours and exposure are settings.

Night is compressed. Below a radiance of .05 the sky is raised by a power of .4, and a small floor stands for a city night. A true night would be about a million times darker than noon; here the light on open ground falls by a factor of about 160 (winter, bright moon) to 330 (summer).

## When things update
The state is checked every half second without a GPU and ten times a second with one. The light is put together again when the sun has moved .2°, the weather changes or a lamp setting changes: about once a minute in live time. Shadows are redrawn at the same moments.
