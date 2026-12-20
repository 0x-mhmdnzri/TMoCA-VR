# Movement

The desktop eye follows small floor steps with exponential damping at 15 per second. Jumps above 32 cm snap to the target, and destination selection resets eye height. The guided pitch settles by elapsed time. The XR tracking branch bypasses desktop eye smoothing.

tests/visual.py refreshes collision.json before tests/routes.mjs. See routes.json for the circuit, reverse connectors, alcoves and tour. The browser test holds W for 18 frames from the original approach. A second run starts on the doorway axis at (21, 0, 21), yaw 45 degrees and speed 2.5 m/s. It sends W continuously for 44 animation frames, crossing the 24.2 m glass threshold and reaching (10.38, 0, 10.38) in the atrium. The recorded lateral difference stayed under 10 cm. [The trace](BEFORE_AFTER_COMPARISONS/after/walk.json) includes x, y, z and exposure per sample. This checks input, automatic opening and crossing on the centreline. Oblique door contact, stereo comfort and headset tracking have not been tested.
