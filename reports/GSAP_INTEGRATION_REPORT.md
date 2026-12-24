# GSAP integration

GSAP 3.15.1 was added with npm, the project's package manager (`npm install gsap`, package.json and package-lock.json). It is bundled by Vite. No CDN is used.

## Where it is used

| Change | Before | After | File |
|---|---|---|---|
| Settings menu (M, menu button, click outside, place choice, aerial map) | `hidden` toggled instantly | fades in over 0.18 s, out over 0.14 s | src/main.ts, src/controls.ts unchanged callers |
| Reference photo overlay (C key, photo list) | instant | same fades | src/main.ts |
| Plan (P key, button) | instant | same fades, returns to its CSS opacity of 0.94 | src/main.ts |
| Loading bar | vanished when the last asset loaded | fades out over 0.35 s | src/main.ts |
| Artwork information panel, image viewer, selection hint | instant | same fades; the hint is driven every frame but only starts a tween when its state changes | src/artworks/interact.ts |
| Aerial map panel | instant | same fades | src/aerial.ts |
| Museum lamps when the lamp setting or opening hours change | jumped between 0, 0.16 and 1 | eases over 0.35 s | src/environment.ts |

All of it goes through src/transitions.ts, described in MOTION_ARCHITECTURE.md.

## What GSAP does not touch

- Walking, running, collision and floor following. They stay in the render loop in src/main.ts with delta-time smoothing.
- Mouse look and touch look. Input sets the angles directly.
- The WebXR head pose and projection. src/xr.ts is unchanged.
- The sun, moon, sky, weather and exposure. Exposure eases with 0.4 s / 0.8 s constants. Weather eases with a 1.25 s time constant, but see problem 4.
- The camera when an artwork or plaque is chosen. Interaction still never moves or turns the visitor.

## Problems found while integrating

1. Lamp level stalled short of 1. `state.lamps` is written only in `refresh()`, and the refresh stopped as soon as the tween ended. tests/test.py timed out waiting for `environment.state.lamps===1`. Fixed by refreshing until `state.lamps` equals the eased value.
2. Keys were swallowed after choosing a place. The keyboard handler ignores keys while a `select` has focus. An instantly hidden menu lost focus at once. A fading one kept it for 140 ms, so W pressed straight after a choice did nothing (tests/test.py line 36). `hide()` now blurs any focused element inside the panel when the fade starts.

3. Fades took minutes on slow frames. GSAP's default lag smoothing (`lagSmoothing(500, 33)`) counts any frame longer than 500 ms as 33 ms. The software path draws one frame every few seconds, so the 0.35 s loading-cover fade needed about eleven frames. The page then reported ready only after several minutes, which made pipelines/registers.py time out at 400 s. `gsap.ticker.lagSmoothing(0)` in src/transitions.ts makes fades follow wall-clock time. After the fix, the same headless page was ready 179 s after loading, and registers.py completed. On a normal display frames are far below 500 ms, so the setting changes nothing there.

4. Weather picked in the menu never eased. The settings callback called `wake()`, which emptied the refresh key. The weather loop applied the whole change in one frame whenever that key was empty, and also on every profile except Ultra, High and Cinematic Ultra, and in XR. Now `wake(false)` from the menu only forces a redraw. The weather eases on every path except the software renderer, where each sky redraw takes seconds. Scripts and tests still call `wake()` and get the instant jump they rely on. Three other switches were instant and now follow the eased weather:
   - the fog and cloud removal of the crystal-clear profile, through an eased `clarity` value;
   - the snow cover, `.85 × clamp(snow / 0.3)`;
   - wet ground, `clamp(rain / 0.5)`.

   A headless run with the full path forced (`?gpu`) changed crystal → overcast with cloud cover rising 0.02 → 0.16 → 0.29 → 0.39 → … → 0.77 over 11 frames, where it had previously jumped to 1 in one.
5. Selection feedback was instant. The 6 % brightening of the work under the visitor's aim now eases over 0.15 s through `approach()`, with an `onUpdate` that asks the on-demand renderer for a frame. Its tween is released when the slot is rebuilt (`release()` in src/transitions.ts).

## Checks run

- `npx tsc` and `npm test`: pass.
- `python tests/test.py` against Vite on port 5186 in headless Chrome with SwiftShader: pass after the two fixes above. It covers walking, the plan jump, the art switch, the tour, language and the phone layout.
- The OS reduced-motion setting is honoured: every duration becomes 0. This was checked by reading the code, not in a browser with the setting on.
- Not checked: behaviour at 30, 90, 120 and 144 Hz on real displays, and any WebXR session. See WEBXR_MOTION_VALIDATION.md.
