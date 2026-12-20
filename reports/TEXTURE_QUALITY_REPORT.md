# Textures
Colour, normal and roughness maps per surface, 1024 px, seamless, JPEG. Colour maps are read as sRGB, the others as linear data.

| Map | Repeats every | Texels per cm |
|---|---|---|
| Concrete, rubble, carpet, plaster | 3.85 m | 2.7 (plaster 1.3) |
| Slate | 3.2 m | 3.2 |
| Setts, court paving | 2.4 m | 4.3 |
| Lawn | 4.1 m | 2.5 |
| Studded rubber | .64 m | 16 |

- Anisotropic filtering 4 with a GPU, 1 without. Mipmaps throughout.
- Rubble and lawn repeat visibly on long walls and from the air.
- The lightmap is one 2048 px WebP at about 4 texels per metre, stored in 8 bits.
- KTX2 was not used: it needs an encoder that is not installed, and everything in public/ together is 11 MB.
