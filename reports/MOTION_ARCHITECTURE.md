# Motion architecture

Two kinds of motion are kept apart.

**Simulated motion** runs once per frame in the render loop (`renderer.setAnimationLoop` in src/main.ts, which WebXR also uses). It covers walking, collision, floor following, mouse look, exposure adaptation, weather easing, wind, birds and the sun. All of it uses elapsed time:

- Frame time is capped at 0.2 s, so a suspended tab or a loading stall cannot throw the visitor through a wall.
- `move()` in src/motion.ts subdivides every step into pieces of at most 7 cm and checks floor height and walls on both axes for each piece.
- Velocity approaches the input with `1 − e^(−k·dt)`, which gives the same curve at any frame rate. k is 9 per second when speeding up and 14 per second when stopping. At 1.4 m/s that leaves about 0.10 m of glide after the key is released (0.16 m before this change).
- The camera uses Euler order `YXZ` (yaw, then pitch), so mouse look has no roll and no discontinuity at the poles of its pitch range.

**Presentation transitions** are discrete changes of state, owned by src/transitions.ts:

| Export | Role |
|---|---|
| `MOTION` | The only place durations and easing are set: 0.18 s in, 0.14 s out, 0.35 s for the loading cover and lamps, `power2` easing. No bounce, elastic or scale effects. |
| `show(el)`, `hide(el)`, `toggle(el, on?)` | Fade a DOM panel to and from its own CSS opacity, then clear the inline style. `hidden` is set only after a fade-out ends. |
| `isOpen(el)` | True while shown or fading in. Callers use it instead of `!el.hidden` so a closing panel counts as closed. |
| `approach(obj, key, goal, s)` / `moving(obj)` | Ease one numeric field. Used for the lamp level, so dependent lighting updates from one source. |

Ownership: a `WeakMap` holds at most one tween per element or object. A new request kills the previous tween, so repeated toggles cannot stack. Entries disappear with their elements. GSAP keeps its own requestAnimationFrame ticker for DOM tweens. With its default `autoSleep` of 120 it stops after about 120 idle frames, so it does not run as a second loop while nothing is fading. Lag smoothing is off (`gsap.ticker.lagSmoothing(0)`), so a fade lasts its stated time in wall-clock seconds even when frames are slow.

Reduced motion: when `prefers-reduced-motion: reduce` matches, every duration is zero and end states apply at once.

Never animated by this module: the XR camera, the rig position, the look angles, the sun direction and shadows. A change of time or weather drives the physical inputs (`settings`), and the environment derives sky, light and shadow from them.
