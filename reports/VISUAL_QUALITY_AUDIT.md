# Visual audit

The local Ar-1/TMoCA index contains 254 entries. All files decoded for contact-sheet review and matched the listed SHA-256 values. This was thumbnail triage followed by selected comparisons, not individual camera calibration. The dataset includes plans 87 and 6048. No surveyed sections or dense metric mesh were identified. See geometry.json and validation.md for earlier evidence and limits.

1. P0. Keep plan 87 circulation. Photo 15 shows much deeper shadow around the atrium and curved ramp. Photo 9501 has four bright wells above a darker floor, while the initial view of room 5 clips much of its wall. The camera-selected point source and bright fill contributed to that difference.
2. P0. The facade in 22 sits beneath a real sky. The garden and aerial captures exposed a continuous plane. The original sun and sky used different vectors. Replace the sky lighting direction and derive relief from terrain tiles.
3. P1. Photo 6094 shows a dark central ceiling with localized wall light. The original additive artwork halos and abruptly moving lights exaggerated the effect. Compare room 2. Diagonal cladding also compressed its texture along one axis.
4. P2. First-pass timings rose on CPU. Reduce the terrain grid and software integration samples. A cached cube produced a diagonal boundary in the court and was discarded.

The paired captures use fixed navigation destinations. They differ in exposure settling and sometimes backing resolution. They are unsuitable for registering individual photographic pixels.

## Cycles revision

The previous render of gallery 5 showed square beam sections. The panorama in 9501 shows a curved transition. A second camera closer to the southern edge revealed that the first curved section obscured the wells. Reducing the flare from 95 to 68 cm and lowering the luminous diffuser brought the openings into view. The camera remains approximate. The aerial view exposed the missing street network and bare park. The new perimeter uses mapped footprints, roads and a planted park polygon. The six supplied examples guide materials, light and atmospheric contrast. Their architecture was not imported.
