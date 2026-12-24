# Photorealism audit

Round of 23 December 2026. This audit covers the 39-section brief "Extreme Cinematic Photorealism, Environmental Authenticity & Natural Interaction Overhaul". Each row names the evidence. "Done" means code or output exists and was run. "Partial" means a stated part is missing. "Open" means the acceptance test was not possible here. The build machine has 8 CPU cores and no GPU, so every browser check ran on the SwiftShader software path. Nothing here was looked at in a headset.

| Area | State | Evidence and gap |
|---|---|---|
| Blender skills (11) | Partial | All 11 SKILL.md files read, and 13 runs made with Blender 5.3.1 (SKILL_EXECUTION_REPORT.md). review_shots crashed with no OpenGL context. image-to-3d validate checked 0 objects. No image-to-3D reconstruction was attempted (no calibrated views). |
| Reference images | Done | REFERENCE_IMAGE_MANIFEST.json has 316 records: 254 museum and 62 mountain. 212 have licence metadata. Every record has `texture_suitability: false`. `pipelines/commons.py` collected 60 free-licence Commons mountain photos with GPS. Season and lighting come from capture date and computed sun position; snow only from captions. |
| Architecture | Partial | ARCHITECTURAL_RECONSTRUCTION_REPORT.md. QA found 3,535 coplanar overlaps; no flicker was shown in the browser views tested. COLMAP registered 10 of 37 entrance photos (7 usable). The triangulated facade proportions agree with the model within about 3 %. The scoop depth and the atrium could not be determined (SFM/README.md). |
| Materials | Partial | MATERIAL_FIDELITY_REPORT.md. The procedural micro-height, the 4K scans and a preset Blender concrete look-dev exist. Photo-derived textures are forbidden (AGENT.md), so the brief's 8K/16K photo masters were not made. |
| Texture baking | Partial | TEXTURE_BAKING_REPORT.md. Runtime GI atlas rebaked this round. The Blender AO bake of the terrain ran but is not used at runtime. |
| Lighting and look-dev | Partial | LIGHTING_LOOKDEV_REPORT.md. Accent coverage fixed and rebaked; gallery contrast measured before and after. The 3:1–5:1 target is reported per slot, not met everywhere. |
| Blender export | Done for the terrain | BLENDER_EXPORT_VALIDATION.md. GLB round trip passed. The museum is not exported through Blender (generated in build.ts). |
| Asset QA | Done (verdict: rejected) | ASSET_QA_REPORT.md |
| GSAP and environmental transitions (§21–29) | Done | GSAP_INTEGRATION_REPORT.md, MOTION_ARCHITECTURE.md. GSAP 3.15.1 is bundled, not loaded from a CDN. It drives panel fades, lamp easing and artwork highlight. Reduced motion is honoured. Weather from the menu, crystal-clear fog and cloud, snow and wet ground now ease instead of switching. Not checked at 30–144 Hz on real displays. |
| Head pose, mouse look and locomotion | Done | No tween targets the camera or the XR rig (WEBXR_MOTION_VALIDATION.md). The walk uses exponential velocity smoothing, with a faster stop (rate 14) than start (rate 9). No forced camera; the cinematic view is opt-in (V key). |
| WebXR | Open | Code read only. No headset, no emulator. |
| CINEMATIC_PHOTOREALISM_ULTRA profile | Done | CINEMATIC_PHOTOREALISM_ULTRA.json maps to profile 4 in render.ts, with no automatic downgrade. GPU frame time not measured. |
| Before/after and photographic validation | Partial | PHOTOGRAPHIC_VALIDATION/README.md. Metrics exist; cameras not registered; sheets kept local. |
| Blender reference renders | Done | BLENDER_REFERENCE_RENDERS/: 3 Cycles CPU renders. |
| Final acceptance | Open | Independent visual judgement, headset comfort and registered photo match are still outstanding. |

## Rules kept

- No photograph was used as a texture, projected or baked.
- No light level was described as measured. Accent heads added this round are marked as settings.
- No inferred volume was promoted to measured geometry.
- The light was rebaked after the lamp set changed.
- No artwork record was invented: the 107 slots keep their placeholders.
- Masters, the Blender working files and the dataset binaries stay out of git.
