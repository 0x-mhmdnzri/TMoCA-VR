# Artwork API contract

This is what the viewer expects from a server that manages artworks. It suits an ASP.NET Core backend. No such server exists yet. Until there is one, the viewer reads the files in `public/artworks/` and keeps curator edits in the browser's IndexedDB (`LocalRepository` in `src/artworks/data.ts`).

## Switching the viewer to a server

Create `public/artworks/config.json`:

```json
{ "apiBase": "https://museum.example/api/artworks" }
```

The viewer then reads and writes through `HttpRepository`. Curators open the site with `?curator`. They type an access token, which is sent as `Authorization: Bearer <token>`. **The server decides who may write.** The client checks nothing that matters for security.

## Data

The shapes are `ArtworkSlot`, `Artwork`, `ArtworkPlaque` and `SlotVersion` in `src/artworks/types.ts`.

- **Slots and plaques** are built from the walls and keyed by slot id, for example `G2-03`. The full list, with positions, is `reports/ARTWORK_SLOTS.json`. The server stores only changes to a slot. Position and rotation are not writable, because they belong to the wall.
- **Artworks** hold everything shown on the plaque and in the panel. Leave unknown fields out; never send placeholder text. `imageUrl` must be an absolute or site-relative URL of the runtime image. The server keeps the master file as uploaded.

## Endpoints

| Method and path | Who | Body | Answer |
|---|---|---|---|
| `GET /catalogue` | anyone | | `{ slots: {id: Partial<ArtworkSlot>}, plaques: {id: Partial<ArtworkPlaque>}, artworks: Artwork[] }` |
| `PUT /artworks/{artworkId}` | curator | `Artwork` | `204` |
| `POST /artworks/{artworkId}/image` | curator | `multipart/form-data`, field `file` | `{ imageUrl, thumbnailUrl, masterUrl, width, height }` |
| `PATCH /slots/{slotId}` | curator | `{ slot: Partial<ArtworkSlot>, plaque: Partial<ArtworkPlaque> \| null }` | `204` |
| `GET /slots/{slotId}/versions` | curator | | `SlotVersion[]`, newest first |
| `POST /slots/{slotId}/versions/{savedAt}/restore` | curator | | `204` |

## What the server must do

- **Uploads.** Accept JPEG, PNG, WebP or AVIF of at most 80 MB, with each side between 256 and 16384 px. Decode the image to check this; do not trust the extension.
- **Files.** Keep the master bytes unchanged. Write a runtime copy whose longest side is at most 4096 px, as WebP or JPEG in sRGB, and a thumbnail of at most 512 px.
- **Versions.** Save a version on every `PATCH` and every artwork `PUT` that changes a slot's content. Restoring a version creates a new version.
- **Responses.** Answer `401` without a token, `403` for a token that may not write, `409` when a slot id is unknown, and `422` for invalid data.
- **CORS and caching.** Allow the site's origin. Send `Cache-Control: no-cache` on `GET /catalogue`, so that changes appear at the next visit.
- **Rights.** Check that the museum may show each image. Store the credit and rights in `attribution` and `rightsInformation`.

## Without a server

1. In curator mode, save the edits in the browser.
2. Press **Export JSON**. This downloads `slots.json` and `artworks.json`, plus every image saved in that browser.
3. Put the images in `public/artworks/images/`.
4. Change each `imageUrl` that starts with `local:` to `/artworks/images/<file>`.
5. Replace the two files in `public/artworks/` and publish.

No code changes or rebuild are needed.
