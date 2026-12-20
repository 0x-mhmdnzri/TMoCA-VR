# Accuracy of the sky
`python tests/astro.py` compares src/astro.ts with PyEphem 4.2.1, an independent implementation. Results: astronomy-check.json.

| | Compared | Largest difference |
|---|---|---|
| Sun | 296 instants, 2020 to 2030 | .015° |
| Moon | 270 instants | .053° |
| Six bright stars | 53 positions, 2026 and 2027 | .024° |
| Lit part of the moon | 600 instants | .0015 |
| Sunrise, sunset, twilight | 14 days | 3 s |
| Moonrise, moonset | 14 days | 13 s |
| Tehran clock offset | 30 dates, 1977 to 2026 | none |

The Moon's own diameter is .5°, so none of this is visible. The sky is laid over the building with the fitted north (residuals .2 to 1.2 m, 3 m at the portal), which is the larger source of error: perhaps a degree. Refraction near the horizon changes with the weather and is an average here. No photograph with a known time was used as a check.
