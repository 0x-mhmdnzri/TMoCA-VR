# Whole days
`python tests/day.py` steps through four days of 2026 at half-hour intervals with a clear sky and at three-hour intervals under full cloud: 224 states, all values in day-night-timeline.json.

Checked: every value is finite; light on open ground never jumps by more than a factor of eight in half an hour (the steepest part is twilight); no direct light arrives from below the horizon; outside lamps are on when the sun is 3.5° down; noon is at least 60 times brighter than the darkest hour and at least twice as bright as noon under cloud.

Pictures of one day at the entrance: LIGHTING_REFERENCE_COMPARISONS/day-at-the-entrance.jpg.

These are checks of consistency. No light level was measured at the museum, so agreement with reality is not shown.
