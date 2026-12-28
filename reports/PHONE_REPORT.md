# Phone view: reload loop and layout

## Cause of the repeated reloads

No code in the page reloads it. The loop came from the browser: a mobile browser that runs out of memory for a tab stops it and
loads it again (mobile Safari then reports that a problem repeatedly occurred), and every new attempt ran out the same way.

`tests/phone_memory.py` emulates a 390×844 phone at device pixel ratio 3 with a mobile user agent and touch, takes the GPU path a
real phone takes (`?gpu`), and adds up what the page created once the visit has loaded. These are sizes computed from the
textures and buffers the page made, not driver readings. A real phone was not available for this work.

| Measure (phone, profile Balanced) | Before | Round 1 | Now (Android user agent) |
|---|---|---|---|
| Pixel ratio, drawing buffer | 3, 1170×2532 | 2, 780×1688 | 2, 780×1688 |
| Multisampled canvas | 106.6 MB | 47.4 MB | 47.4 MB |
| Textures on the GPU (with mipmaps) | 1,390.8 MB | 350.9 MB | 237.6 MB |
| Decoded image copies (CPU) | 1,030.5 MB | 250.6 MB | 75.9 MB |
| Geometry buffers | 765 MB¹ | 226.4 MB | 186.7 MB |
| JS heap | 853.3 MB | 298.5 MB | 262.7 MB |
| Shadow map | 33.6 MB | 33.6 MB | 33.6 MB |

¹ Measured on the intermediate build with the texture fix but the old terrain; the first run did not yet count geometry.

Where it went:

- **Interior textures.** The concrete, oak and plaster maps are 4096², 89 MB each on the GPU; eight were in use.
- **Terrain.** The clipmap took its segment count from `innerHeight × devicePixelRatio`. A tall portrait phone at ratio 3 got 512
  segments per tile, 586 MB of tiles, more than a 1080p desktop gets (256).
- **Label atlases.** The plaque pages (4096×3960, two) and the sign board (4096²) were canvases of the full size.
- **Pixel ratio.** Every profile except VR Performance rendered at the full device ratio, 3 on most phones.

## Changes

- `src/device.ts`: `phone` for phones and tablets (user agent, or an iPad that reports itself as a Mac with touch); `?phone` forces
  it and `?desktop` turns it off. The body gets the class `phone`.
- `pipelines/phone.py` writes `public/phone/`: colour maps to 1024 px on the longer side, normal, roughness and occlusion maps to
  512 px. 54 files, 4.5 MB in all, listed in `src/phone.json`. Light atlas pages (read texel by texel), the HD set, artwork images,
  the plan and the reference photographs are left out. A reduced copy is a resampling of the same source; no detail is added and
  the source licence applies (`reports/TEXTURE_SOURCE_MAPPING.json`).
- `src/build.ts`: on phones the loading manager and the default manager swap listed paths for their reduced copies.
- `src/geography.ts`: at most 128 terrain segments on phones.
- `src/render.ts`: on phones at most 2 device pixels per CSS pixel and 2.4 MP in all.
- `src/artworks/display.ts`, `src/collection.ts`: half-size plaque pages and sign board on phones, same cell layout.
- `src/relight.ts`: on phones the two light-atlas downloads (about 98 MB each when decoded) are decoded one after the other, and
  the scratch canvas is released at once on every device.
- `src/main.ts`: phones and tablets start on Balanced at any width (a landscape phone, 844 px wide, used to get High).

## Second round: still reloading on an iPhone

The first round was reported as still reloading on an iPhone. No iPhone was available here, so this round measured WebKit itself
(Playwright's WebKit, iPhone 13 emulation; it is not iOS and has no iOS memory limit) and made the page recover on its own.

**What WebKit showed** (`tests/webkit_memory.py`, private memory of WebKit's web and GPU processes; a bare WebGL page costs about
280 MB and 270 MB). The build pushed in the first round, on the full phone path: GPU process 1.7 GB (peak 1.9 GB), web process
0.75–0.94 GB. With the further cuts below the full path still reached 1.4–1.5 GB in the GPU process while loading and then **lost its
WebGL context before the first frame**, the failure an iPhone shows as a reload. WebKit's GPU process came to about twice the
allocations the page requests (`tests/gl_budget.py`: about 680 MB held at once on the full phone path), so the full path cannot be
made to fit by trimming alone. The lite path settled at about 0.6 GB web and 0.84–0.87 GB GPU (peaks 0.85 and 0.93 GB).

**What changed:**

- **iPhone and iPad start on the lighter view** (`src/device.ts`), with a notice in the header and a *Full view* button. Android
  phones keep the full phone path. The lighter view is the lite path used without a GPU: Lambert materials, simple shadows at
  1024 px, lighter planting and terrain, pixel ratio 1.
- **Crash guard.** A tab that iOS stopped is opened again in the same tab with its `sessionStorage` kept and without `pagehide`
  having run. Each visit marks itself open at start and closed on `pagehide` or when hidden, so a visit still marked open at the next
  start ended in a crash. On a phone, one failure gives the lighter view, two also drop the distant mountains and city, three show a
  message with *Try again* instead of loading again: the loop ends. A lost WebGL context counts as a failure and reloads one step
  lighter instead of leaving a black screen. `?full` is taken once and removed from the address, because iOS reloads a crashed tab
  at the same address. `?lite` asks for the lighter view on any phone.
- **Less memory on every phone path:** colour maps 512 px (1024 for the leaf atlas and the interior maps), detail maps 512 px
  (75 files, 5.7 MB, `pipelines/phone.py`); plaque pages at 3/8 size; decoded image copies dropped once a texture is on the GPU
  (nothing uploads them again: no HD swap on phones, no file texture is cloned, a lost context reloads); near tree crowns at 0.6 of
  full detail; no HD set.
- **Fixed on the way:** Safari without `AudioContext` (only the prefixed one) no longer throws when sound starts. A park tree kind
  without a distant portrait is now skipped instead of stopping the end of loading; this was only seen with an intermediate edit
  during this work, never in a pushed build.

## Touch and layout

- A one-finger drag measures its own step from `clientX/Y`. `movementX/Y` is not dependable for touch on every mobile browser;
  only the finger that started the drag turns the view.
- `overscroll-behavior:none` on the page, so a drag that begins outside the canvas cannot pull to refresh; `touch-action:manipulation`
  on controls, so a double tap does not zoom.
- `viewport-fit=cover` with safe-area padding on the header, footer, sheets and the stick.
- Header and footer heights are measured (`--head`, `--foot`) and the menu, plan, map button and stick are placed from them,
  instead of fixed offsets that the header outgrew when it wrapped.
- Touch screens: 44 px tap targets; the fullscreen button is hidden where the browser has no element fullscreen (iPhone Safari),
  and the VR button while no headset is available.
- Phones in portrait: the menu and the work panel are bottom sheets; the plan is centred under the header; the menu button is an
  icon below 480 px (its text remains the accessible name); the wordmark goes below 400 px; the cinematic letterbox is offered in
  landscape only. Phones in landscape: the menu is a side panel, and the room description is hidden to keep the view clear.
- Tablets: the side menu stops above the footer caption.
- The start button reads *Loading… n%* and stays disabled until the visit is ready.
- At the first start on a touch screen, a short note explains the gestures; it goes after the first drag, stick or double tap, or
  after ten seconds, and is not shown again in that browser. The help text in the menu describes touch, not keys.
- Double-tap the floor to walk there (through the same collision as the stick; any other input stops it). A tap on a work still
  opens it, and the hint reads *Tap* instead of *E*.
- The stick's knob follows the thumb.
- No grey tap flash, long-press callout or text selection in the view; the work panel's text stays selectable.
- The lighter-view notice is a row of the header, so the plan, the menu and the map button, placed from the header's height, stay
  clear of it. The stick hides while the plan is open; in short landscape the map button moves to the right, away from the stick.

`tests/phone_layout.py` checks 320×568, 360×640, 375×667, 390×844, 430×932, 568×320, 844×390, 768×1024 and 1024×768, in Persian and
English, at the intro, walking, menu and plan: no overlay leaves the screen or covers another, the page does not scroll sideways,
every button and select is at least 40 px, and a one-finger drag turns the view. With the iPhone user agent the lighter-view notice
is shown and is part of the check. Result: pass at every size (`reports/phone/layout.json`;
screenshots are written next to it and kept out of git).

## Not verified

No real phone or tablet was used. The allocation tables come from desktop Chrome emulating a phone; the process sizes come from
Playwright's WebKit on Windows, which renders through ANGLE without a GPU and has no iOS memory limit. Where an iPhone's limit
lies was not measured. On the iPhone where the reloads were seen, the visit should now open on the lighter view; if it is
stopped once more, the next start steps down further and the third shows a message instead of reloading.
