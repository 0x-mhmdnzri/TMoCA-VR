# Artwork slots and interaction

## What exists

| Part | Where | State |
|---|---|---|
| 108 slots on the gallery walls | `src/art.ts`, listed in `reports/ARTWORK_SLOTS.json` | built from the model's walls; the positions are chosen for the walkthrough, not taken from a hanging plan |
| 8 placeholder compositions drawn in the page | `src/art.ts`, records in `public/artworks/artworks.json` | `placeholder: true`; the panel says they are not collection works. No artwork data was supplied, so none is invented |
| Frames: black wood, oak, white float, aluminium, none; mat with bevelled window, canvas sides, soft contact shadow, glass (GPU path) | `src/artworks/display.ts` | |
| Plaque 14 × 9 cm, 3 mm thick, right of the frame by default (or left), centre 1.45 m above the floor | same | text drawn into a shared atlas |
| Light on frames and plaques | same | taken from the baked light of the wall behind (BVH ray to the wall, its light-map UVs extended over the slot). Replacing a work never needs a rebake |
| Focus and opening: centre ray, free mouse, touch tap, keyboard E or Enter, Escape to close, VR controller ray | `src/artworks/interact.ts`, `src/main.ts`, `src/xr.ts` | reach 7 m for works, 3 m for plaques; any wall, floor or ceiling between eye and work blocks it |
| Panel in Persian (RTL) or English (LTR) with the language switch; long text clamped with "More"; "View colours" opens the image on neutral grey | same, `index.html` | |
| Curator: `?curator` in the address. Upload (JPEG, PNG, WebP, AVIF; 256–16384 px; ≤ 80 MB), fields fa/en, frame, fit, slot size, plaque side, shown or hidden; preview, save, cancel, versions, restore, export JSON | `src/artworks/curator.ts`, `src/artworks/data.ts` | |
| Storage | `LocalRepository` (IndexedDB of that browser: original file as master, WebP ≤ 4096 px as runtime image, catalogue, versions) or `HttpRepository` when `public/artworks/config.json` names a server | |
| Server contract | `reports/ARTWORK_API_CONTRACT.md` | for an ASP.NET service; not built here |

## Checked on 2026-12-21 (playwright, Chrome with SwiftShader, built site)

| Check | Result |
|---|---|
| Slots built and shown | 107 of 107, 214 hit targets (before the merge with main; 108 after it, see below) |
| Centre-ray focus, G2-02 from 2.2 m | focus `art` at 2.15 m; E opens the panel with the placeholder notice |
| Plaque focus from 0.5 m | focus `plaque` at 0.50 m |
| G9-11, G5-03 | focus and panel as above |
| Focus right after a jump (menu stop, plan click, `pose`) | **was broken**: the ray used the camera matrix of the previous frame, so focus stayed stale until the visitor moved. Fixed by updating the rig's matrices before casting (`src/main.ts`) |
| Curator upload of a 1200 × 900 PNG to G2-02 | saved; frame, mat and image shown upright |
| Reload | upload and titles still there (IndexedDB) |
| Second save, versions, restore | two versions listed; restoring the first brings back its title |
| Visitor page (no `?curator`) in the same browser | sees the served placeholder, no edit button, no curator form |
| Page errors | none |

## Not checked here

- **A real VR headset.** None is available. The controller path shares `cast()` with the desktop path and was only exercised through the code shared with desktop.
- **Touch on a real phone.** Only a pointer tap was simulated.
- **The HTTP repository against a running server.** No server exists yet; the client follows the contract.

## Security

`?curator` only shows the tools. With local storage the edits stay in that one browser, and the site's published content changes only when exported files are committed. That is not access control. Anyone can open the tools for their own browser. Publishing for many editors needs the server in `ARTWORK_API_CONTRACT.md`, with authentication and roles kept on the server. The page holds a curator token only in `sessionStorage`, and only when the server is used.

## After the merge with main (2026-12-21)

Main had its own frame labels and editor (src/collection.ts) on the same placeholder paintings. Running both would have put two tags, two editors and two stores on every work, so the slot system above replaced them. The office door plates and level signs from that module live on in src/signs.ts. No published record was lost: exhibition/ held only its README. The owner's tests/offices.py was ported to the slot system and passes on the dev server: 108 unique slots, click to open, edit, upload, save, export, reload, and open from the plaque. The crosshair dot used to swallow a click aimed at the exact centre of the screen; it now lets clicks through.
