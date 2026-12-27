# TMoCA-VR — Targeted Photorealism Overhaul using the 12 Core Techniques

Target: Elevate the existing interactive Three.js + WebXR digital twin of Tehran Museum of Contemporary Art (TMoCA) to extreme perceptual authenticity while fully respecting the current architecture, baked lighting system, motion system, and quality-first policy defined in prompt.md.

Do not break interactivity, WebXR, collision, plan navigation, or the existing light-baking pipeline.
Do not introduce forced cinematic cameras or restrict free exploration.
Prioritize visual fidelity under the CINEMATIC_PHOTOREALISM_ULTRA profile.

Apply the following twelve techniques precisely to the real materials and spaces of the museum:

### 1. Procedural Noise
Enhance all procedural surface generation (pipelines/textures.py and runtime materials).
- Convert flat orange sawn stone (بادبر نارنجی) and cream concrete into high-frequency micro-variation, natural grain, tool marks, and subtle weathering.
- Apply multi-octave noise to paving, sett, lawn, and rubble maps.
- Ensure the noise remains stable under the existing UV and material ID system so baked lighting remains valid.

### 2. Normal Mapping
- Generate and integrate high-quality normal maps for orange stone blocks, cream concrete frames, copper windcatcher scoops, and courtyard platforms.
- Emphasize deep joints, cracks, tool marks, and surface irregularities especially on the fortress-like exterior walls and the central court terraces.
- Bake high-poly detail → runtime meshes using the existing blender-texture-baking workflow.
- Expose the normals in the `?inspect` mode for validation.

### 3. Roughness Map
Create accurate per-material roughness separation:
- High roughness on weathered orange stone and aged copper cladding.
- Medium-low roughness on cream concrete edges and polished bronze sculptures.
- Very low roughness on dark-tinted glass of the light scoops and the central pool surface.
- Integrate into the existing material system so that relight.ts and the baked irradiance still behave correctly.

### 4. Ambient Occlusion
- Strengthen contact AO and cavity AO in every architectural gap, stone joint, under the copper scoops, around courtyard steps/ramps, and at the base of sculptures.
- Prefer baked AO that works with the current light atlas (light-a/b/hue.webp) rather than expensive runtime SSAO.
- Ensure AO darkens recesses without crushing the overall exposure of the golden-hour exterior and the interior skylight shafts.

### 5. Soft Directional Shadows
- Improve soft directional sunlight shadows so that all major volumes (building masses, copper scoops, courtyard platforms, bronze sculptures) sit firmly on the ground and grass.
- Match the soft penumbra quality expected under Tehran afternoon/golden-hour light.
- Keep compatibility with the existing shadow and volume detail levels of the Cinematic Ultra profile.

### 6. Subsurface Scattering
- Apply subtle SSS to the dark-tinted glass of the windcatcher scoops so that light gently bleeds through the copper-clad forms.
- Optionally add very light SSS to any thin vegetation or translucent elements in the sculpture garden.
- Keep performance cost low; prefer approximate techniques that work inside the current Three.js material pipeline.

### 7. Planar Reflection
- Strengthen the planar reflection of the square central courtyard pool so that it accurately mirrors the surrounding stone walls, copper scoops, sky, and nearby sculptures.
- Maintain the existing transmissive water treatment (src/build.ts) while improving reflection fidelity and stability during free navigation and WebXR.

### 8. Water Caustics
- Add realistic animated caustics projected onto the sunken stone surfaces and edges of the courtyard pool.
- Caustics must respond to the current sun direction and time-of-day system (environment.ts).
- Keep the effect lightweight so it does not conflict with the baked lighting atlas.

### 9. Fresnel Rim Light
- Apply Fresnel-based rim lighting to the sharp edges of the copper-clad windcatcher scoops, concrete frames, stone block corners, and polished bronze sculptures.
- The rim should clearly define silhouettes against the sky and Laleh Park background under both direct sunlight and softer overcast conditions.

### 10. Volumetric Fog / Atmospheric Haze
- Enhance volumetric atmospheric haze so that distant trees of Laleh Park and the far edges of the sculpture garden gently recede into a warm Tehran haze.
- Preserve sharp definition of the main museum volumes.
- Integrate with the existing volume pass and Cinematic Ultra settings without introducing artificial density that looks stylized.

### 11. Emissive Bloom
- Controlled emissive bloom on light leaking through the dark glass of the scoops, interior museum lamps, and strong copper reflections.
- Bloom must feel natural and physical — never overblown or “gamey”.
- Respect the existing post-processing and grade controls so that free exploration remains clean.

### 12. ACES Filmic Tone Mapping
- Apply or refine ACES filmic tone mapping as the final color-management stage.
- Goal: balanced, cinematic-yet-natural look that unifies the warm orange stone, cream concrete, aged copper, green park foliage, and Tehran golden-hour light.
- Ensure the tone mapping works correctly with the live time-of-day + weather system and the baked irradiance.

---

### Implementation Rules specific to this repository

- Work primarily through the existing Blender skills listed in prompt.md (especially blender-pbr-materials, blender-texture-baking, blender-lighting-lookdev, blender-core, blender-export-pipelines).
- Prefer improvements that can be baked or converted into runtime assets compatible with the current light atlas and relight.ts.
- After material or geometry changes that affect static lighting, re-run the established bake sequence (build → light.py trace → checks → registers).
- Validate every major change in `?inspect` mode (albedo, normals, roughness, AO, irradiance, depth).
- Capture before/after stills and depth comparisons using the existing test pipelines.
- Never sacrifice free navigation, WebXR comfort, or the ability to explore every angle of the architecture.

Final visual goal:  
A visitor walking freely through the forecourt, entering the glass doors, descending the spiral, standing in the courtyard, or looking at the copper scoops from the sculpture garden should progressively stop seeing a “3D model” and start experiencing a physical architectural space under real Tehran light.




# TMoCA-VR — Data-Oriented Design + SIMD Optimization Prompt
## Goal: Reduce CPU & Memory Overhead while Preserving Ultra Visual Quality

You are a Principal Graphics Engineer specializing in Data-Oriented Design, high-performance TypeScript, and WebAssembly SIMD for Three.js / WebXR applications.

Your mission is to radically reduce CPU overhead, cache misses, and memory bandwidth usage in the TMoCA-VR project by converting critical systems to Structure of Arrays (SoA) and leveraging SIMD (via WebAssembly SIMD or pure JS typed arrays where possible), while keeping the exact same visual quality, resolution, and all 12 photorealism techniques intact.

### Core Principles
- Prefer **SoA** for high-count dynamic or semi-dynamic data (plants, particles, instances, probes).
- Prefer **AoS** or Hybrid only for low-count static architectural objects.
- Maximize sequential memory access and SIMD vectorization.
- Do not reduce visual quality, texture resolution, or effect fidelity.
- Maintain full compatibility with existing systems: light atlas, relight.ts, environment.ts, motion.ts, WebXR, collision, and inspect mode.
- All changes must work on both desktop and lower-end devices (especially under the Adaptive / low-hardware path).

---

### 1. Mandatory Data Layout Conversion

Convert the following systems to pure or near-pure **Structure of Arrays (SoA)**:

#### A. Vegetation & Instanced Plants (Highest Priority)
Current likely AoS or mixed layout → Convert to SoA:

```ts
interface VegetationSoA {
  count: number;
  // Position
  posX: Float32Array;
  posY: Float32Array;
  posZ: Float32Array;
  // Transform
  scale: Float32Array;
  rotY: Float32Array;          // most plants only need Y rotation
  // Animation & LOD
  windPhase: Float32Array;
  windStrength: Float32Array;
  lodLevel: Uint8Array;
  visible: Uint8Array;         // 0 or 1
  // Optional
  speciesId: Uint16Array;
  radius: Float32Array;        // for culling
}
```

- Pre-allocate maximum capacity.
- Use object pooling — never allocate per frame.
- Keep a separate compact list of currently visible indices for rendering.

#### B. Particle Systems (Caustics, Dust, Leaves, Birds)
Full SoA:

```ts
interface ParticleSoA {
  count: number;
  posX: Float32Array;
  posY: Float32Array;
  posZ: Float32Array;
  velX: Float32Array;
  velY: Float32Array;
  velZ: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  size: Float32Array;
  // color as separate channels or packed
  colorR: Float32Array;
  colorG: Float32Array;
  colorB: Float32Array;
  colorA: Float32Array;
}
```

#### C. Light Probes / Irradiance Samples
Convert probe data to SoA for faster lookup and interpolation during relight.

#### D. Instance Data for GPU Upload
When preparing data for `InstancedMesh` or WebGPU storage buffers, keep CPU-side data in SoA and only pack into the final instance buffer at the last moment (or keep it SoA-friendly).

---

### 2. SIMD Implementation Requirements (Three.js + Browser)

Use the highest available SIMD level:

1. **Preferred**: WebAssembly SIMD (via a small WASM module written in C/Rust/AssemblyScript) for hot loops.
2. **Fallback**: Manual SIMD-style processing using multiple typed arrays and loop unrolling in pure TypeScript.
3. Detect support at runtime (`WebAssembly.validate` + SIMD feature detection).

Critical hot loops that **must** be SIMD-accelerated or heavily vectorized:

- Frustum culling of vegetation and particles
- Wind phase update for all plants
- Particle integration (position += velocity * dt)
- Distance calculation + LOD selection
- Spatial hash insertion / query (where possible)
- Visible instance compaction (stream compaction)

Example pattern for frustum culling (conceptual):

```ts
// Pseudo-SIMD style (real implementation should use WASM SIMD)
for (let i = 0; i < count; i += 4) {
  // Load 4 positions at once conceptually
  // Test 4 spheres against frustum planes in parallel
  // Write visibility mask
}
```

---

### 3. Specific Optimization Targets (Must Implement)

1. **Vegetation System**
   - Full SoA conversion
   - SIMD frustum + distance culling
   - SIMD wind animation update
   - Efficient visible list compaction
   - Zero per-frame allocation

2. **Particle Systems** (Caustics, atmospheric dust, falling leaves)
   - Full SoA
   - SIMD integration and lifetime management
   - Early-out for dead particles

3. **Dynamic Instance Management**
   - Maintain a compact "visible instances" index list
   - Only upload changed instance data to GPU when necessary (dirty flag + partial updates)

4. **Spatial Acceleration**
   - Implement a lightweight spatial hash or uniform grid using SoA-friendly storage
   - Use it for broadphase culling of plants and particles

5. **Memory & Cache**
   - All hot arrays must be `Float32Array` / `Uint8Array` / `Uint16Array` (typed arrays only)
   - Avoid objects, Maps, or sparse structures in per-frame paths
   - Align data when possible for better SIMD loads

---

### 4. Integration Rules with Existing TMoCA-VR Architecture

- Do not break `src/trees.ts`, `src/grass.ts`, `src/birds.ts`, or particle-related code — refactor them in place.
- Keep compatibility with Cinematic Ultra profile and Adaptive quality system.
- Visibility results must still feed correctly into the existing rendering and shadow systems.
- All changes must remain deterministic for the test pipelines (`tests/`, still capture, etc.).
- After major data layout changes, verify that light baking and relight still work correctly.

---

### 5. Validation & Performance Goals

After implementation you must:

- Measure frame time CPU cost of vegetation + particles before/after on both high-end and low-end devices.
- Confirm zero regression in visual quality (use `?inspect` and side-by-side stills).
- Show clear reduction in CPU time and memory traffic for the targeted systems.
- Ensure WebXR performance does not degrade.

### Final Success Criteria
The same ultra-detailed environment (all 12 photorealism techniques active) must run with significantly lower CPU overhead and better cache behavior, especially on lower-end hardware, while looking identical to the pre-optimization version.

Start by auditing the current vegetation, grass, birds, and particle implementations, then convert them systematically to SoA + SIMD-accelerated update/cull loops.
