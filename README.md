# TMoCA VR

نسخهٔ آزمایشی محلی برای بررسی مقیاس و مسیرها. ابعاد، ترازها و عناصر تکمیلی تخمینی‌اند. از این مدل برای اندازه‌برداری استفاده نکنید.

## Run locally
Use Node 22.12+ or 24, run `npm ci`, then `npm run dev -- --host 127.0.0.1 --port 5186`. Open http://127.0.0.1:5186 in a WebGL 2 browser. For production run `npm run production`. Check the result locally with `npm run preview`. Serve dist at the origin root. Keep the application private pending rights clearance. No external runtime CDNs.

The visit starts outside, on the forecourt; walk up to the glass doors and they open. Click Start or drag. Use WASD/arrows, Shift to run, Esc to release the mouse, M for settings, P for the plan, T for the guided walk, C for a reference overlay. Click the plan to jump to that point. The destinations menu also has an aerial view. Paintings are invented placeholders and can be switched off in settings. Drag on mobile and move with the pad. Use the destinations menu to jump between nominal levels. The plan marker uses the approximate plan transform. The red triangle can leave the plan for exterior locations.

## WebXR
Use an immersive-vr browser with an available headset on localhost or a trusted HTTPS origin. A standalone headset cannot reach the desktop via its own localhost. Select comfort settings before entering. Left stick drives movement, right stick snaps or rotates continuously. Hold trigger over a walkable surface then release. Select via hands where supported. Use system controls to end immersive mode. Seated offset adds 45 cm. Physical tracking is never clamped by the virtual collision proxy. Stay within a clear physical play area. No headset verification or comfort certification.

## Court
src/court.ts holds the terraces, flights and retaining walls in plan 87 pixels. src/motion.ts walks on the same data, so a change there moves both the geometry and the floor.

## Entrance
src/door.ts animates the two leaves and supplies their collision line while they are shut. tests/routes.mjs treats them as open; tests/test.py walks through them.

## Light
Time, weather, sky and lamps come from one state in src/environment.ts; see reports/ENVIRONMENT_LIGHTING_ARCHITECTURE.md. The visit opens at the present time in Tehran with live weather from Open-Meteo, so it is dark there at night. The menu (M) sets another date and hour, an accelerated day, simulated weather, the museum lamps, an astronomy view and close-range views of materials.

public/light-a.webp, light-b.webp and light-hue.webp hold indirect light from twelve sources; src/relight.ts adds them up. Their charts follow the build order, so any change to static geometry or lamps needs a new bake: `npm run build`, serve dist on port 5186, `python pipelines/light.py trace` (about three minutes on 6 processes), `python tests/check_light.py`, `python pipelines/inventory.py`, `python pipelines/registers.py`, then build again. The atlas uses 1984 of its 2048 rows: more charted geometry needs a second page or a lower density.

## Works on the walls
107 slots along the gallery walls (src/art.ts, listed in reports/ARTWORK_SLOTS.json) hold eight placeholder compositions. They are drawn in the page and say so in their panel. Look at a work and press E (or click, tap, or point the VR controller) for its panel in Persian or English. Plaques open from up to 3 m. Frames, plaques and their light are built in src/artworks/. Their light comes from the baked wall behind them, so changing a work needs no new bake.

Add `?curator` to the address to upload and describe works, choose frame, fit and plaque side, and save, list versions and restore them. Without a server the edits stay in that browser (IndexedDB); "Export JSON" writes slots.json, artworks.json and the images for public/artworks/. With a server named in public/artworks/config.json (`{"apiBase": "…"}`) the page uses the API in reports/ARTWORK_API_CONTRACT.md. `?curator` only shows the tools; it is not access control. See reports/ARTWORK_INTERACTION_REPORT.md.

## Interpretive lower levels
A door in the north wall of Gallery 9 leads down to three invented office levels (src/annex.ts, reports/LOWER_LEVEL_RECONSTRUCTION_REPORT.md). No source documents such spaces. They are labelled as interpretive everywhere, and the menu switch turns them off.

## Inspection and Cinematic Ultra
`?inspect` adds a menu of diagnostic views: live or baked light only, albedo, normals, roughness, baked irradiance, depth, wireframe, UVs, material ids and geometry confidence (src/inspect.ts). The Cinematic Ultra profile raises shadow, volume and planting detail and swaps in 2048 px maps from public/hd/ (src/hd.ts, reports/CINEMATIC_ULTRA_CONFIGURATION.json). Make them with `python pipelines/textures.py 4096 masters/textures`, `python pipelines/scans.py 2k hd`, then `python pipelines/hd.py`. masters/ stays out of git.

## Cinematic view
Press V or the header button for eight slow shots (forecourt from above, the glass doors, the atrium, the spiral descent, the oil pool, the court basin, the garden and a branch tip) with fades, 2.39:1 bars, vignetting, faint lateral colour and grain (src/volume.ts, `grade`). Space holds the frame; V exits and movement returns control. Camera places are chosen for the picture, not taken from photographs. Glass and water are transmissive (src/build.ts), birds fly, perch and call (src/birds.ts, src/sound.ts). See reports/CINEMATIC_VIEW_REPORT.md. `?gpu` forces the full path on a machine without a GPU, for stills only.

## Surroundings
src/context.ts draws the mapped quarter, src/street.ts the avenue, src/trees.ts and src/grass.ts the planting. Evidence, guesses and licences: reports/EXTERIOR_REFINEMENT_CHANGELOG.md and reports/ASSET_LICENSE_REGISTRY.json. `python pipelines/scans.py`, `flora.py`, `stars.py` and `context.py` rebuild the assets.

## Sound
src/sound.ts synthesizes footsteps, breeze and room echo. Switch it off in settings.

## Without a GPU
src/device.ts detects CPU rasterization and switches to Lambert shading, lighter trees, no grass blades, no light in the air, no rain and no antialiasing. Motion runs at reduced resolution; a full-resolution frame follows when the view rests. Nothing is redrawn while the scene is still.

## Reproduction
`python pipelines/textures.py` regenerates the procedural concrete, rubble, carpet, paving, sett, lawn and rubber maps and needs no dataset. The step below only concerns the older photo-derived maps and requires the sibling dataset, which is not in this folder at present.

Run `python3 pipelines/prepare.py` from this folder with numpy and opencv-python-headless. It reads the sibling dataset and retained COLMAP component 1. The upstream SfM experiment is in ../TMoCA-Dataset/tools/sfm.py and requires its own separate temporary directories. Do not rerun it over the original results. Runtime meshes are generated by src/build.ts from the annotated plan, material maps and geometric profiles. src/motion.ts uses segmented swept movement on a layered height field.

For local Chrome validation install Playwright for Python. With the dev server running, use `python3 tests/check.py 9 1` to refresh collision fixtures and captures, then `npm test`. For additional views pass entry, pool and 5. tests/test.py checks walking, plan jumps, the guided walk, the art switch and the phone layout. See reports/geometry.json, reports/sources.json and reports/validation.md before using results.

`python pipelines/acquire.py ../TMoCA-Dataset` collects freely licensed photographs from Wikimedia Commons and Openverse with their provenance, and `pipelines/classify.py` labels and groups them (the labels are estimates). `pipelines/matchview.py` renders the model from the comparison cameras and measures it against reference photos (reports/REFERENCE_RENDER_VALIDATION/).

tests/astro.py compares the sky with PyEphem, tests/day.py runs whole days, tests/volume.py checks the light in the air. They need `pip install ephem tzdata playwright pillow numpy` and the built site on port 5186.

## Lower junction

The foot of the ramp connects to Gallery 9 and the proposed cinema passage. The switchable annex stair starts at Gallery 9. The earlier department study in reports/OFFICE_STUDY.md is an alternate layout. Its code in src/offices.ts and src/collection.ts is inactive. Use the curator interface above for new labels. Existing drafts from the alternate collection interface are not migrated.

## Geographic data
Before starting a fresh checkout, run `python pipelines/geography.py` and `python pipelines/skyline.py` with numpy, scipy, rasterio, opencv-python, osmium and curl. These create the three local binary files required under public/. Keep raw and processed datasets out of Git. See public/geography.txt for credits. Elevations use little endian unsigned quarter metres with a 128 m offset, including below sea level. Run `python tests/geography.py depth` against Vite on 5186. If ../TMoCA-Dataset/geography/dem/glo30/ holds the nine GLO-30 tiles, copy them into references/geography/terrain-elevation/source-dem/ first and the pipeline skips the download. Without the three files the scene still loads, with no terrain or city massing, and the console names the missing file.

Reference stills: `still(width,height)` in the browser console returns a PNG of the current view at any size, for example 3840×2160, 5120×2880 or 7680×4320. Above the GPU viewport limit (4096 px a side here) the frame is cut into setViewOffset tiles of one frustum. Nothing is upscaled or sharpened. Bloom and the volume pass run per tile, so a multi-tile frame can show seams in them. `python tests/still.py all` checks that a tiled frame matches a single tile and writes the three sizes of the Alborz view to reports/BEFORE_AFTER_COMPARISONS/still/, which is gitignored.

### Local review

Run `python tests/cinema.py` on port 5186 to check the film controls. `python tests/depth_views.py review --width 1920 --motion` records local images and frame intervals during a short pan at each stop. The default width is 3840. Use `--base` for an isolated production preview. The script selects Balanced and verifies the drawing buffer. Capture tags `native-before` and `native-final` against their respective builds, then open [the comparison slider](tests/compare.html) locally. Run `python pipelines/depth_comparison.py native-before native-final` for image diagnostics. Run `python tests/realism.py` for desktop profile checks, including the rain, flock and glass probe.

For the private study cut, open the packed study in background Blender with `blender -b reports/OFFLINE_REFERENCE_RENDERS/TMoCA-study.blend --python-exit-code 1 -P pipelines/study.py`. Build the site again, serve it on loopback and run `python pipelines/film.py http://127.0.0.1:5186`. This uses Chrome, Playwright, Pillow, the macOS Arial fonts and FFmpeg with libx264. `--edit` reuses the local frames. The High profile capture writes the private cut, credits and frames to `reports/BEFORE_AFTER_COMPARISONS/film-realism/`. It reads the existing Cycles stills from the sibling `film-integration/` folder. Keep them private pending rights review.


## Production and motion checks

Vite minifies the app and worker. The production step also compacts inline CSS, HTML between tags and JSON in dist. It tries Brotli and gzip on each output, verifies round trips and keeps only smaller variants. Original images remain byte-identical. A host must negotiate compressed files and send the correct Content-Encoding, Content-Type and Vary headers. Vite preview is for local checks. For example, a private Caddy host can use this site block from the project root.

```caddy
http://127.0.0.1:8080 {
    root * ./dist
    file_server {
        precompressed br gzip
    }
}
```

Adaptive is the desktop default on a detected Radeon Pro 560X. Select another quality with M. Adaptive uses lower terrain and vegetation detail, the existing simpler optics and dynamic internal resolution. The stationary cap is 1920 × 1080 pixels by area and at most 1.5 device pixels per CSS pixel. Moving resolution can fall to 65% of that scale. The weather preset is independent.

Use Chrome with Python Playwright and a built preview on port 5199. Run `python3 tests/walk_fps.py --profile 5 --frames 60 --out reports/walk-local.json`. For longer runs increase the sample count. The fixed poses measure rendering during camera motion. They bypass collision logic and do not measure headset presentation. See [the prompt audit](reports/PROMPT_AUDIT.md).

## نقشهٔ هوایی

دکمهٔ لوزی سمت چپ یا کلید B نقشهٔ سه‌بعدی را باز می‌کند. نقطهٔ سبز جای بازدیدکننده و پیکان سفید جهت نگاه را نشان می‌دهند. روی نام سالن بزنید تا از بالا به آن برسید. برای بازگشت بدون جابه‌جایی، ضربدر یا Esc را بزنید. اگر نشانگر ماوس قفل است، B را بزنید. با فعال بودن گزینهٔ کاهش حرکت سیستم، پرواز حذف می‌شود.

در حرکت عادی، مسیر در فاصلهٔ ۳ و ۸ متری تخمین زده می‌شود. در پرواز، مقصد انتخابی اولویت دارد. Three.js بافت‌ها و برنامه‌های گرافیکی مورد نیاز را در زمان آزاد آماده می‌کند. آمار آماده‌سازی در `window.stats.ahead` در دسترس است. این پیش‌بینی تضمینی برای حذف همهٔ مکث‌ها نیست.
