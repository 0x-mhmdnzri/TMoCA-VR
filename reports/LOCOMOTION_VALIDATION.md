# Locomotion
- Walking 1.4 m/s by default, adjustable from .6 to 4. Shift multiplies by 2.2. Diagonal input is clamped, so it is no faster.
- Speed follows input with an exponential response (rate 9 per second), independent of frame rate. No head bob and no look smoothing.
- The floor is a height field over rooms, ramps and terraces. A step above 29 cm is refused, movement is checked every 7 cm, and blocked movement slides along walls. Flights are walked as slopes through the treads.
- There is no rigid-body engine, gravity or jump: nothing in the building needs them and the height field cannot drop a visitor through a floor.
- Guided walk, keyboard, pointer lock, touch pad and plan jumps are covered by tests/test.py, including an uninterrupted walk from the forecourt through the doors to the atrium.
- Comfort has not been judged by people.
