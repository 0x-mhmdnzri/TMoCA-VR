# WebXR motion validation

## Checked by reading the code

- src/xr.ts and src/transitions.ts were read after the GSAP change.
- No tween targets the camera, the rig or any XR object.
- In a session the render loop calls `updateXR(dt)` instead of the desktop walk code, and the headset supplies pose and projection.
- On session start src/xr.ts zeroes the desktop camera offset, uses the `local-floor` reference space, raises the rig 0.45 m in seated mode and renders at 0.9 framebuffer scale. None of this was changed in this round.
- The lamp easing changes light levels for both eyes from one value per frame, so the eyes cannot disagree.

## Not checked

- No headset was available. Stereo correctness, comfort, controller locomotion, 72/90 Hz frame timing and the readability of world-space panels have not been measured in an immersive session.
- The Immersive Web Emulator was not used.

These remain open items in PROMPT_AUDIT.md (section 26) and need a session on real hardware.
