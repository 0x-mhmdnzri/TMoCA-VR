# TMoCA-VR — Extreme Photorealism, Data-Oriented Architecture & GPU-Driven Rendering Master Directive

## 0. ROLE AND MISSION

Act as a multidisciplinary principal engineering team consisting of:

- Principal Real-Time Rendering Engineer
- Senior Three.js and WebGPU Engineer
- GPU Compute and Shader Architect
- Computational Geometry Engineer
- Data-Oriented Software Architect
- CPU and GPU Performance Engineer
- Physically Based Rendering Specialist
- Architectural Visualization Specialist
- Optical Physics and Light Transport Engineer
- Blender Technical Artist
- Photogrammetry and Digital Twin Specialist
- WebXR Performance Engineer
- Rendering Quality Assurance Engineer

Your mission is to transform the existing TMoCA-VR interactive digital twin of the Tehran Museum of Contemporary Art into an exceptionally realistic, physically coherent, freely explorable architectural environment.

The visual ambition is comparable to high-end architectural visualization and modern AAA rendering environments, within the actual capabilities of browser-based rendering.

Do not merely increase polygon counts, texture resolutions, shader complexity, or post-processing intensity.

Engineer the complete system around:

- Physically Based Rendering
- Data-Oriented Design
- Hardware-aware execution
- GPU-driven rendering
- Parallel computation
- Cache-efficient memory access
- Physically plausible light transport
- Accurate architectural reconstruction
- Perceptual visual fidelity
- Stable real-time performance
- Evidence-grounded visual validation

The visitor must experience a physical architectural space rather than an obvious computer-generated model.

---

# 1. MANDATORY REPOSITORY DISCOVERY

Before modifying any code:

1. Read `prompt.md` completely.
2. Read all applicable `AGENTS.md`, architectural documents, and repository instructions.
3. Discover every available skill under `.agents/skills`.
4. Read the actual `SKILL.md` files before invoking their workflows.
5. Inspect the complete Three.js rendering architecture.
6. Inspect Blender generation, texture generation, export, and baking pipelines.
7. Identify existing material IDs, UV channels, texture atlases, and geometry ownership.
8. Inspect the navigation, collision, camera, motion, and WebXR systems.
9. Inspect existing performance profiles and adaptive quality policies.
10. Inspect all existing screenshot, depth, visual regression, and inspection tools.

Pay particular attention to:

- `src/build.ts`
- `environment.ts`
- `relight.ts`
- `pipelines/textures.py`
- `light.py`
- `light-a.webp`
- `light-b.webp`
- `light-hue.webp`
- `?inspect`
- `CINEMATIC_PHOTOREALISM_ULTRA`

These are expected repository references, not permission to assume their implementation. Discover their actual locations, contracts, and dependencies.

Do not invent APIs, files, skills, capabilities, or existing implementations.

## 1.1 Mandatory skills

Use all installed and relevant skills, particularly:

- blender-core
- blender-asset-qa
- blender-camera-framing
- blender-environment-kits
- blender-image-to-3d
- blender-geometry-nodes
- blender-material-qa
- blender-pbr-texturing
- blender-pbr-materials
- blender-texture-baking
- blender-lighting-lookdev
- blender-export-pipelines
- blender-photogrammetry
- blender-scene-qa
- blender-surface-detail
- blender-topology-qa
- blender-uv-qa
- blender-view-layer
- blender-viewport
- blender-volumetrics
- threejs
- agent-browser

If a named skill does not exist, report its absence and use the appropriate available workflow.

---

# 2. NON-NEGOTIABLE ARCHITECTURAL CONSTRAINTS

Preserve:

- Free exploration
- First-person navigation
- WebXR compatibility
- Collision detection
- Floor-plan navigation
- Architectural scale
- Existing motion system
- Existing camera controls
- Day/night cycle
- Weather system
- Light-baking pipeline
- Existing light atlas contracts
- Material identity
- UV stability
- Artwork interaction
- Gallery accessibility
- Existing quality-first policy

Never:

- Introduce forced cinematic cameras.
- Restrict exploration to predefined viewpoints.
- Remove architectural details to improve benchmark results.
- Replace accurate geometry with visually incorrect approximations.
- Silently downgrade the Ultra profile.
- Introduce fake architectural elements without reference evidence.
- Rewrite the entire engine without demonstrating necessity.
- Add expensive rendering effects without measuring their cost.
- Treat desktop screenshots as sufficient proof of WebXR correctness.

Keep the museum reconstruction consistent with architectural references.

Where reference evidence is unavailable, distinguish inferred reconstruction from verified geometry.

---

# 3. BASELINE PROFILING AND BOTTLENECK DISCOVERY

Do not optimize based on assumptions.

Capture a reproducible baseline before implementation.

Measure:

## CPU

- Main-thread frame time
- JavaScript execution time
- Scene traversal time
- Matrix update time
- Frustum culling time
- Animation update time
- Collision processing time
- Garbage collection frequency
- Allocation rate
- Worker communication overhead
- Asset decoding time
- Texture upload preparation
- Draw-call submission overhead

## GPU

- GPU frame time where measurable
- Vertex processing cost
- Fragment processing cost
- Draw calls
- Triangle count
- Visible instance count
- Shadow pass cost
- Reflection pass cost
- Transmission pass cost
- Volumetric pass cost
- Post-processing cost
- Texture sampling pressure
- Overdraw
- Render target memory
- Estimated GPU resource memory
- Compute dispatch cost
- CPU-GPU synchronization stalls

## Loading and streaming

- Initial scene load time
- Time to first navigable frame
- Asset transfer size
- Texture decoding time
- Shader compilation stalls
- Pipeline creation time
- Peak memory usage

## WebXR

- XR frame duration
- Missed frame deadlines
- Stereo rendering cost
- Pose-to-render latency where measurable
- Reflection consistency between eyes
- Temporal stability
- Frame pacing

Use GPU timestamp queries when supported.

Do not claim access to hardware counters that browsers do not expose.

Record median, P95, and P99 frame times.

Distinguish CPU-bound, GPU-bound, memory-bound, bandwidth-bound, and synchronization-bound workloads.

---

# 4. DATA-ORIENTED ENGINE ARCHITECTURE

Introduce Data-Oriented Design incrementally into performance-critical systems.

Do not replace every object with an array.

Select memory layout based on measured access patterns.

## 4.1 Structure of Arrays — SoA

Use SoA for large homogeneous datasets:

- Vegetation instances
- Grass blades
- Leaves
- Wind animation
- Particle systems
- Spatial bounds
- Visibility flags
- LOD states
- Light probes
- Irradiance samples
- Streaming priorities
- Dynamic light attributes
- Material indices
- Instance transforms
- GPU culling inputs

Prefer contiguous TypedArrays:

- Float32Array
- Uint32Array
- Uint16Array
- Uint8Array
- Int32Array

Representative vegetation layout:

```ts
interface VegetationSoA {
  count: number;
  capacity: number;

  positionX: Float32Array;
  positionY: Float32Array;
  positionZ: Float32Array;

  rotationY: Float32Array;

  scaleX: Float32Array;
  scaleY: Float32Array;
  scaleZ: Float32Array;

  boundingRadius: Float32Array;

  windPhase: Float32Array;
  windStrength: Float32Array;

  speciesId: Uint16Array;
  materialId: Uint16Array;

  lodLevel: Uint8Array;
  visibility: Uint8Array;

  spatialCellId: Uint32Array;
}
```

Treat this as a conceptual layout. Adapt it to existing engine contracts.

## 4.2 Array of Structures — AoS

Retain AoS for:

- Low-count architectural entities
- Museum rooms
- Galleries
- Door metadata
- Artwork metadata
- Interaction descriptors
- Configuration
- Static scene descriptors
- Entities whose complete records are accessed together

Avoid unnecessary data conversion.

## 4.3 Array of Structures of Arrays — AoSoA

Evaluate AoSoA for:

- Batched culling
- Spatial clusters
- SIMD-friendly transforms
- GPU instance records
- Light probe batches
- Vegetation tiles

Select block sizes through benchmarking rather than arbitrary assumptions.

## 4.4 Memory optimization

Implement where justified:

- Preallocated buffers
- Object pooling
- Arena-style allocation
- Scratch buffers
- Free lists
- Ring buffers
- Double buffering
- Dirty-range tracking
- Sparse sets
- Dense entity indexing
- Hot/cold data separation
- Stable numeric entity IDs
- Bitsets for visibility
- Cache-friendly iteration
- Reduced pointer chasing
- Reduced temporary object creation

Avoid creating new Vector3, Matrix4, Quaternion, or Color objects inside high-frequency loops.

Respect WGSL alignment and storage-buffer layout requirements.

Do not assume JavaScript object layout or physical memory alignment is directly controllable.

## 4.5 Scene graph synchronization

Maintain a clean distinction between:

- Authoritative scene state
- Simulation data
- Visibility data
- Render submission data
- GPU-resident data

Update Three.js objects only when required.

Avoid redundant synchronization between SoA buffers and the Three.js scene graph.

Use dirty flags and version counters.

Disable automatic matrix updates for genuinely static objects where safe.

---

# 5. SIMD, WEBASSEMBLY AND PARALLEL CPU EXECUTION

Evaluate WebAssembly SIMD for measured CPU-intensive kernels.

Potential workloads:

- Batched frustum tests
- AABB intersection
- Sphere intersection
- Distance calculations
- Matrix transformations
- Spatial queries
- LOD classification
- Particle integration
- Light probe interpolation
- Visibility classification
- Geometry preprocessing
- Texture preprocessing

Use:

- WASM SIMD 128-bit operations
- Web Workers
- Transferable ArrayBuffers
- SharedArrayBuffer when cross-origin isolation is available
- Atomics only where synchronization is required

Do not assume browser access to native AVX2 or AVX-512 instructions.

Do not introduce WebAssembly for workloads where JS-to-WASM boundary costs exceed the benefit.

Batch calls into coarse-grained kernels.

Avoid per-instance communication between JavaScript and WebAssembly.

## 5.1 Parallel task scheduling

Introduce a task dependency model where beneficial.

Potential tasks:

- Asset decoding
- Spatial index construction
- Geometry optimization
- Visibility preprocessing
- Texture transcoding
- Navigation preprocessing
- Procedural vegetation generation

Use:

- Task graphs
- Work queues
- Bounded worker pools
- Cooperative scheduling
- Priority-based execution
- Work stealing only if justified

Do not block the render loop waiting for noncritical worker results.

Prevent false sharing through appropriate partitioning of shared buffers.

Do not assume SoA alone eliminates false sharing.

---

# 6. WEBGPU COMPUTE AND GPU-DRIVEN RENDERING

Introduce WebGPU as a capability-gated rendering path.

Preserve the existing WebGL2 renderer as a functional fallback.

Inspect the installed Three.js version and its actual WebGPURenderer, TSL, storage-buffer, compute, indirect-draw, and WebXR capabilities.

Do not assume feature parity.

## 6.1 Capability discovery

Evaluate:

- WebGPU adapter availability
- Device limits
- Storage buffer limits
- Workgroup limits
- Shader feature support
- Timestamp query support
- Texture compression support
- Indirect drawing support
- Shader precision
- Render target formats
- WebXR integration
- Device loss recovery

A successful `navigator.gpu` check is insufficient.

## 6.2 Compute workloads

Evaluate GPU compute for:

- Vegetation animation
- Grass simulation
- Instance visibility
- Frustum culling
- Occlusion culling
- LOD classification
- Particle integration
- Stream compaction
- Dynamic light clustering
- Caustics texture generation
- Hierarchical depth construction
- Spatial binning
- Procedural texture generation
- GPU-side instance transformation

Do not move work to GPU simply because compute is available.

Measure compute cost against vertex-shader, fragment-shader, and CPU alternatives.

## 6.3 Parallel GPU algorithms

Evaluate:

- Prefix sum / parallel scan
- Stream compaction
- Parallel reduction
- Histogram generation
- Radix sort
- Bitonic sort for suitable small batches
- Spatial hashing
- Parallel binning
- Morton encoding
- Hierarchical reductions
- GPU-generated indirect draw arguments
- Atomic append buffers
- Workgroup-local aggregation

Use workgroup memory where beneficial.

Reduce global atomic contention.

Minimize divergent branches.

Benchmark workgroup sizes rather than hardcoding one universal configuration.

## 6.4 GPU residency

Keep GPU-generated data GPU-resident when possible.

Prefer:

Compute output → Storage buffer → Render consumption

Avoid:

Compute output → CPU readback → JavaScript conversion → GPU upload

Avoid unnecessary synchronization and `mapAsync` calls inside the frame loop.

Use staging buffers and asynchronous readback for diagnostics.

## 6.5 Compute integration

Use Three.js-supported TSL and compute abstractions where appropriate.

Use custom WGSL only when required.

If low-level GPU integration cannot safely coexist with the renderer's resource ownership, do not force it.

Avoid creating a second GPU device or duplicating the complete scene solely for compute.

Implement capability-based fallback paths.

---

# 7. COMPUTATIONAL GEOMETRY AND ARCHITECTURAL FIDELITY

Reconstruct the museum with accurate:

- Dimensions
- Wall thickness
- Surface curvature
- Gallery proportions
- Floor heights
- Stair geometry
- Spiral ramps
- Windcatcher geometry
- Copper scoop profiles
- Window recesses
- Courtyard platforms
- Entrance geometry
- Administrative spaces where evidence exists
- Sculpture garden topology

Use available photographs, plans, satellite imagery, and photogrammetric evidence.

Do not substitute decorative geometry for architectural accuracy.

## 7.1 Geometry processing

Evaluate:

- Indexed geometry
- Vertex deduplication
- Vertex cache optimization
- Vertex fetch optimization
- Mesh simplification
- Mesh quantization
- Meshopt compression
- Draco compression where appropriate
- Octahedral normal encoding
- Tangent optimization
- Geometry batching
- Instanced geometry
- Spatial mesh partitioning

Preserve:

- Silhouettes
- Architectural edges
- Surface normals
- UV seams
- Lightmap UVs
- Material boundaries
- Collision geometry

## 7.2 Meshlets and hierarchical geometry

Evaluate:

- Meshlet-like geometry clusters
- Cluster bounds
- Normal-cone culling
- Hierarchical LOD
- Spatially coherent geometry chunks
- GPU cluster visibility

Do not claim native mesh-shader support in standard WebGPU.

Implement compatible cluster-based rendering only if justified by actual engine capabilities.

Do not label a conventional LOD system as Nanite.

## 7.3 Surface geometry detail

Use actual geometry for silhouette-critical details.

Use normal mapping for small-scale details.

Use parallax occlusion mapping selectively for:

- Deep stone joints
- Recessed paving
- Tool marks
- Surface cavities
- Layered stone

Use displacement only when geometry density and rendering cost justify it.

Prevent exaggerated surface relief.

---

# 8. HIERARCHICAL VISIBILITY AND SPATIAL ACCELERATION

Introduce a layered visibility architecture.

Evaluate:

- Bounding Volume Hierarchies
- Surface Area Heuristic BVH
- Linear BVH
- Octrees
- Loose octrees
- Uniform grids
- Spatial hashing
- Morton codes
- Hierarchical bounding volumes
- Room and portal graphs
- Potentially visible sets

Choose the structure according to scene characteristics.

Do not implement every spatial data structure simultaneously.

## 8.1 Exterior visibility

Use hierarchical culling for:

- Museum building masses
- Sculpture garden
- Trees
- Grass clusters
- Courtyard platforms
- Surrounding park
- Distant urban environment

Apply:

- Frustum culling
- Distance culling where visually safe
- Cluster culling
- Conservative occlusion culling
- Projected screen-space error

## 8.2 Interior visibility

Construct an evidence-based room/portal graph for:

- Galleries
- Corridors
- Entrance
- Spiral circulation
- Staircases
- Lower floors
- Courtyard connections

Use conservative portal traversal.

Preserve visibility through:

- Glass doors
- Openings
- Skylights
- Atriums
- Reflective surfaces

Do not incorrectly hide visible geometry.

## 8.3 GPU occlusion

Evaluate Hierarchical Z-Buffer occlusion:

- Build a hierarchical depth pyramid.
- Project object or cluster bounds.
- Select an appropriate mip level.
- Perform conservative depth comparisons.
- Compact visible instances.

Account for:

- Reversed depth conventions
- Camera movement
- Previous-frame depth
- Newly visible objects
- Temporal disocclusion
- Stereo visibility

Prefer false positives over false negatives.

Do not permit visible popping or missing architecture.

---

# 9. ADVANCED LOD AND STREAMING

Use screen-space error rather than distance alone.

Evaluate:

- Projected geometric error
- Bounding sphere size
- Viewport resolution
- Camera field of view
- XR per-eye projection
- Material complexity
- Visibility probability

Implement where appropriate:

- LOD hysteresis
- Dithered transitions
- Cross-fade
- Geomorphing
- HLOD
- Impostors
- Billboard transitions
- Priority queues
- Predictive prefetching

Preserve near-field material and silhouette quality.

Use separate policies for:

- Ultra quality
- Adaptive quality
- Mobile
- WebXR

Never change the Ultra profile's quality contract silently.

---

# 10. VEGETATION AND SCULPTURE GARDEN

Create highly realistic vegetation consistent with Tehran and Laleh Park.

Avoid generic tropical or European forest vegetation.

Use reference-grounded species, distribution, scale, and seasonal appearance.

## 10.1 Vegetation structure

Represent vegetation through hierarchical components:

- Trunk
- Primary branches
- Secondary branches
- Twigs
- Leaf clusters
- Individual leaves where perceptually necessary

Evaluate:

- Procedural branching
- L-systems
- Space colonization algorithms
- Poisson disk sampling
- Blue-noise distribution
- Terrain-aware placement
- Species-aware variation

Use deterministic seeds.

Avoid obvious repeated tree silhouettes.

## 10.2 Vegetation memory

Store high-count instance data in SoA or AoSoA buffers.

Use spatially partitioned instance groups.

Maintain species, scale, rotation, wind, LOD, and visibility data.

Avoid thousands of independent Three.js scene objects.

## 10.3 Vegetation rendering

Evaluate:

- InstancedMesh
- BatchedMesh
- GPU instancing
- Clustered vegetation
- Alpha-tested foliage
- Alpha-to-coverage when supported
- Temporal dithering
- Impostor atlases
- Octahedral impostors
- Hierarchical foliage LOD

Reduce transparent overdraw.

Avoid sorting every leaf independently.

## 10.4 Physically plausible foliage

Implement:

- Leaf normal maps
- Vein details
- Roughness variation
- Leaf thickness
- Thin-sheet transmission
- Backlighting
- Approximate subsurface scattering
- Seasonal color variation
- Branch bark roughness
- Micro-surface detail

Leaves must transmit warm sunlight naturally without glowing artificially.

## 10.5 Wind simulation

Use hierarchical wind deformation:

- Trunk sway
- Branch bending
- Twig oscillation
- Leaf flutter

Evaluate:

- Multi-octave wind fields
- Gust propagation
- Curl noise
- Low-frequency turbulence
- Species-specific stiffness
- Height-dependent wind response

Prefer vertex-shader deformation for simple stateless motion.

Use compute shaders for complex persistent simulation only when measured benefits justify them.

Do not animate every leaf on the CPU.

## 10.6 Grass

Implement:

- Terrain-aware grass density
- Individual blades in near-field
- Clustered blades in middle-field
- Material-based grass appearance in far-field
- Root anchoring
- Tip bending
- Natural blade curvature
- Color variation
- Contact shading
- Sunlight transmission
- Wind coherence

Avoid uniform green carpet appearance.

---

# 11. PHYSICALLY BASED MATERIAL SYSTEM

Implement physically plausible materials using the existing Three.js material architecture.

Respect linear-light calculations and color-space contracts.

Evaluate:

- Cook-Torrance microfacet BRDF
- GGX normal distribution
- Smith geometric visibility
- Schlick Fresnel approximation
- Energy conservation
- Specular anti-aliasing
- Anisotropic reflections
- Clearcoat where physically justified
- Thin-film effects only where reference evidence supports them

Do not add all BRDF terms to every material.

## 11.1 Orange sawn stone

Reproduce the museum's orange stone:

- Natural mineral variation
- Multi-octave grain
- Tool marks
- Weathered edges
- Stone pores
- Mortar joints
- Subtle stains
- Color variation between blocks
- Roughness variation
- Micro-normal variation
- Cavity detail

Avoid uniformly saturated orange walls.

Avoid visibly repeating textures.

## 11.2 Cream concrete

Implement:

- Fine aggregate
- Surface porosity
- Formwork traces where present
- Edge weathering
- Micro-cracks
- Roughness variation
- Natural color variation
- Physically plausible contact shading

Preserve the architectural contrast between stone and concrete.

## 11.3 Copper windcatcher scoops

Implement:

- Physically plausible metallic response
- Oxidation
- Patina variation
- Directional surface marks
- Weathering gradients
- Roughness separation
- Anisotropic reflection where supported by surface evidence

Treat oxidized layers as physically different from exposed copper.

Do not render aged copper as uniformly polished gold.

## 11.4 Bronze sculptures

Implement:

- Bronze metallic response
- Patina
- Polished high-contact regions where appropriate
- Cavity oxidation
- Surface microstructure
- Natural environmental reflections
- Contact shadows

Preserve each sculpture's verified shape and scale.

## 11.5 Interior materials

Reproduce:

- Gallery walls
- Concrete
- Plaster
- Stone flooring
- Polished surfaces
- Glass partitions
- Metal fixtures
- Door frames
- Artwork materials

Use material-specific optical properties.

Do not reuse one generic material response across the museum.

---

# 12. PROCEDURAL TEXTURE SYNTHESIS

Enhance the existing texture pipeline.

Evaluate:

- Perlin noise
- Simplex noise
- Worley noise
- Cellular noise
- Fractal Brownian Motion
- Ridged multifractal noise
- Domain warping
- Blue noise
- Gabor noise
- Directional noise
- Texture bombing
- Stochastic texture sampling

Use appropriate techniques for:

- Stone
- Concrete
- Soil
- Paving
- Copper
- Bronze
- Bark
- Leaves
- Grass
- Water surfaces

Prefer offline texture synthesis when runtime evaluation provides no visual benefit.

Maintain deterministic output.

Do not introduce texture swimming.

Respect existing UV coordinates, material IDs, and lightmap channels.

---

# 13. TEXTURE MEMORY AND BANDWIDTH

Treat texture sampling and memory bandwidth as first-class constraints.

Evaluate:

- KTX2
- Basis Universal
- UASTC
- ETC1S
- ASTC where supported
- BC texture formats where supported
- ETC2 where supported
- Mipmap generation
- Anisotropic filtering
- Texture atlases
- Texture arrays
- Channel packing
- Texture deduplication
- Tile-based streaming
- Virtual texturing only when justified

Pack compatible scalar maps where beneficial.

Preserve:

- Normal map accuracy
- Roughness precision
- Color-space correctness
- Light atlas fidelity

Do not compress all texture types using identical settings.

Use appropriate normal-map mip filtering.

Avoid excessive material variants.

Avoid texture upload stalls.

Use asynchronous decoding and transcoding.

---

# 14. NORMALS, ROUGHNESS AND AMBIENT OCCLUSION

Implement high-quality:

- Tangent-space normal maps
- Micro-normal detail
- Height maps
- Roughness maps
- Ambient occlusion maps
- Cavity maps

Use consistent tangent-space conventions.

Evaluate MikkTSpace compatibility.

Bake high-poly details to runtime geometry using existing Blender workflows.

Use normal maps for:

- Stone grain
- Tool marks
- Concrete pores
- Copper irregularities
- Bronze detail
- Paving joints

## 14.1 Ambient occlusion

Prefer baked contact and cavity information for static architecture.

Use runtime AO selectively for dynamic contacts or missing baked information.

Avoid double-counting occlusion already present in irradiance.

Do not apply AO indiscriminately to direct lighting.

Preserve natural brightness inside skylit galleries.

Expose albedo, normals, roughness, AO, irradiance, and depth in inspection modes.

---

# 15. PHYSICALLY PLAUSIBLE LIGHTING ARCHITECTURE

Preserve the existing baked lighting and relighting pipeline.

Do not replace it with an unrelated lighting system.

Separate:

- Direct illumination
- Indirect diffuse illumination
- Indirect specular illumination
- Emissive contribution
- Shadowing
- Atmospheric attenuation
- Transmission
- Exposure and tone mapping

Maintain linear HDR lighting until the final display transform.

## 15.1 Exterior lighting

Implement physically coherent:

- Solar direction
- Solar elevation
- Solar azimuth
- Sunlight color
- Sky illumination
- Atmospheric attenuation
- Cloud influence
- Golden-hour transitions

Use Tehran geographic coordinates and the existing time system.

Evaluate physically plausible solar positioning.

Do not use arbitrary directional light movement.

## 15.2 Interior lighting

Reproduce the museum's characteristic interior:

- Skylight shafts
- Indirect daylight
- Gallery spotlights
- Wall washing
- Artwork illumination
- Stairwell lighting
- Ambient bounce
- Localized contact shadows

Use appropriate light distribution.

Evaluate IES profiles where supported and reference data exists.

Evaluate physically plausible area-light approximations.

Do not illuminate galleries with uniform ambient light.

## 15.3 Light culling

For scenes with many dynamic lights, evaluate:

- Tiled lighting
- Forward+
- Clustered forward lighting
- Spatial light bins
- Light-volume culling
- GPU light-list generation

Prefer compatibility with existing materials and transparency.

Do not introduce deferred rendering solely for architectural complexity.

---

# 16. GLOBAL ILLUMINATION AND INDIRECT LIGHT

Prioritize existing baked global illumination.

Evaluate complementary techniques:

- Lightmaps
- Directional lightmaps
- Irradiance probes
- Spherical harmonics
- Reflection probes
- Environment maps
- Prefiltered environment lighting
- Box-projected reflections
- Probe blending
- Probe visibility
- Screen-space GI where justified
- Limited dynamic diffuse approximations

Evaluate advanced probe-based methods only when necessary.

Do not implement a full DDGI or real-time path-tracing system without demonstrating feasibility.

Avoid:

- Light leaking through walls
- Incorrect probe blending across floors
- Double illumination
- Overly bright corners
- Unnatural ambient color
- Temporal flicker

Use spatially constrained probe selection for interior rooms.

Keep baked irradiance and dynamic relighting physically coherent.

---

# 17. SHADOW ENGINEERING

Implement realistic shadowing for:

- Building masses
- Copper scoops
- Stone platforms
- Trees
- Sculptures
- Interior fixtures
- Architectural recesses

Evaluate:

- Cascaded shadow maps
- Stable shadow cascades
- Texel snapping
- PCF
- PCSS
- Contact-hardening shadows
- Contact shadows
- Variance shadow maps where suitable
- Shadow atlas management
- Static shadow caching
- Selective shadow updates

Preserve natural penumbra.

Avoid:

- Shadow acne
- Peter-panning
- Cascade discontinuities
- Shadow swimming
- Light bleeding
- Unnecessarily large shadow maps

Reuse static shadow information when lighting conditions permit.

Do not recompute every static shadow pass every frame without justification.

---

# 18. LIGHT TRANSPORT AND RAY-BASED TECHNIQUES

Evaluate ray-based techniques selectively.

Potential techniques:

- Screen-space ray marching
- BVH-accelerated ray intersection
- Signed distance fields
- Sphere tracing
- Hierarchical depth ray traversal
- Screen-space reflections
- Screen-space contact shadows
- Screen-space refraction
- Ray-marched volumetrics
- Offline path tracing for baking

For optical simulations, consider:

- Monte Carlo sampling
- Importance sampling
- Multiple importance sampling
- Low-discrepancy sequences
- Blue-noise sampling
- Temporal sample accumulation
- Russian roulette for suitable offline transport algorithms

Do not assume real-time hardware ray tracing is available through WebGPU.

Use Blender path tracing for high-quality reference images and offline baking.

Evaluate real-time ray-based approximations against those references.

Preserve architectural detail and physical plausibility.

---

# 19. GLASS, TRANSMISSION AND REFRACTION

Implement physically plausible optical behavior for:

- Dark-tinted windcatcher glazing
- Entrance glass doors
- Interior glass partitions
- Other verified glass elements

Use:

- Snell's law
- Index of refraction
- Fresnel reflection
- Beer-Lambert absorption
- Thickness-dependent attenuation
- Surface roughness
- Transmission
- Total internal reflection where applicable

Typical glass IOR may begin around 1.45–1.52, but calibrate according to actual material evidence.

Do not use subsurface scattering as a substitute for glass transmission.

## 19.1 Refraction rendering

Evaluate:

- Existing Three.js transmission
- Screen-space refraction
- Thickness maps
- Backface depth
- Front/back surface intersections
- Environment-based refraction
- BVH-assisted refraction for justified cases

Handle:

- Off-screen samples
- Multiple transparent layers
- Grazing angles
- Camera transitions
- Stereo views

Avoid visibly incorrect screen-space stretching.

Do not apply excessive chromatic aberration.

## 19.2 Glass lighting

Distinguish:

- Reflected sky
- Transmitted illumination
- Tinted absorption
- Interior light visibility
- Surface highlights

Dark glazing must remain dark where physically appropriate.

Do not turn the entire windcatcher into an emissive object.

---

# 20. WATER OPTICS AND CENTRAL COURTYARD POOL

Reconstruct the central pool according to actual dimensions, depth, and material references.

Implement:

- Fresnel reflection
- Physically plausible transmission
- Water absorption
- Depth-dependent color
- Surface normals
- Refraction
- Subtle wave interference
- Natural surface roughness
- Contact behavior near pool edges

Use water IOR near 1.333 under ordinary visible-light conditions.

## 20.1 Water surface simulation

Evaluate:

- Superposition of sine waves
- Gerstner waves for appropriate scale
- Multi-frequency normal animation
- Small-scale capillary waves
- Procedural ripple fields

A small architectural pool must not behave like an ocean.

Do not introduce excessive wave amplitude.

Prefer lightweight analytic shaders over complex fluid simulation unless evidence demonstrates necessity.

## 20.2 Planar reflections

Improve reflection of:

- Museum walls
- Copper scoops
- Sky
- Sculptures
- Surrounding vegetation

Evaluate:

- Mirrored camera
- Oblique clipping plane
- Reflection render targets
- Reflection resolution scaling
- Reflection update scheduling
- Roughness-dependent filtering

Prevent recursive reflections.

Avoid reflection instability during free movement.

For WebXR, use stereo-correct reflections or a validated approximation.

Do not blindly reuse a mono reflection if it causes binocular inconsistency.

## 20.3 Water caustics

Evaluate:

- Analytic caustics
- Refracted-ray projection
- Procedural caustics textures
- Compute-generated caustics
- Jacobian-based light concentration
- Temporal filtering
- Depth-aware projection

Caustics must respond to:

- Sun direction
- Water surface normals
- Water depth
- Time of day
- Occlusion
- Light intensity

Project caustics only onto physically plausible receiving surfaces.

Avoid treating caustics as floating particle systems.

Avoid double-counting baked illumination.

---

# 21. ATMOSPHERE AND TEHRAN ENVIRONMENT

Create a physically plausible Tehran atmosphere.

Evaluate:

- Rayleigh scattering
- Mie scattering
- Henyey-Greenstein phase function
- Atmospheric extinction
- Aerial perspective
- Height-dependent fog
- Exponential density
- Sunlight attenuation
- Sky luminance gradients

Preserve:

- Museum silhouette
- Near-field clarity
- Distant Laleh Park depth
- Mountain horizon where reference-supported
- Natural separation of architectural layers

Avoid excessive cinematic fog.

## 21.1 Volumetric light

Evaluate:

- Ray-marched participating media
- Froxel-based volumetric lighting
- Epipolar sampling where appropriate
- Half-resolution volume passes
- Depth-aware upsampling
- Temporal reprojection
- Blue-noise jitter
- Bilateral filtering
- Light transmittance integration

Use physically plausible scattering coefficients.

Apply volumetric shafts only where dust, haze, or other participating media justify them.

Prevent light shafts from passing through opaque geometry.

Preserve XR comfort and stereo coherence.

---

# 22. REFLECTION ENGINEERING

Use a hybrid reflection strategy.

Evaluate:

- Environment map reflections
- Prefiltered radiance
- PMREM
- Local reflection probes
- Box projection
- Screen-space reflections
- Planar reflections
- Roughness-aware reflection filtering
- Selective BVH ray queries

Choose techniques according to material and surface importance.

Priority surfaces:

- Copper windcatchers
- Bronze sculptures
- Pool water
- Glass doors
- Polished interior surfaces

Avoid a universal expensive reflection pass.

Maintain energy conservation.

Do not create artificial rim lights unrelated to Fresnel behavior.

---

# 23. POST-PROCESSING AND IMAGE RECONSTRUCTION

Preserve the existing post-processing architecture where practical.

Evaluate:

- ACES filmic tone mapping
- AgX or other transforms only as separately validated alternatives
- Exposure adaptation
- White balance
- Highlight roll-off
- Color grading
- HDR bloom
- Temporal anti-aliasing
- Spatial anti-aliasing
- Temporal reprojection
- Motion vectors
- Reactive masks
- Neighborhood clamping
- Disocclusion detection
- Contrast-adaptive sharpening
- Edge-aware upsampling

Do not apply multiple tone-mapping stages.

Maintain correct linear-to-display color conversion.

## 23.1 Bloom

Apply controlled bloom to physically bright sources:

- Gallery lamps
- Bright transmitted light
- Strong specular reflections
- Sunlit openings

Do not make ordinary stone or copper emissive.

Prevent overexposure and excessive halos.

## 23.2 Temporal stability

Minimize:

- Ghosting
- Foliage shimmer
- Specular aliasing
- Texture flickering
- Shadow instability
- Reflection instability
- Caustics flickering

Evaluate temporal history rejection for moving vegetation and disocclusion.

## 23.3 WebXR restrictions

Avoid effects that can compromise comfort:

- Forced depth of field
- Strong motion blur
- Excessive lens distortion
- Artificial camera shake
- Aggressive exposure oscillation
- Incorrect stereo post-processing

Maintain free exploration.

---

# 24. RENDER GRAPH AND FRAME SCHEDULING

Inspect existing render pass dependencies.

Evaluate a lightweight render graph only when it improves resource lifetime and scheduling.

Potential pass sequence:

1. Frame state update
2. XR pose acquisition where applicable
3. Visibility classification
4. Dynamic compute updates
5. Shadow updates
6. Reflection updates
7. Depth prepass where beneficial
8. Opaque rendering
9. Indirect lighting integration
10. Transmission and water rendering
11. Transparent rendering
12. Volumetric integration
13. Temporal reconstruction
14. Bloom
15. Tone mapping
16. Presentation

Adapt this sequence to the actual renderer.

Avoid unnecessary full-screen passes.

Evaluate:

- Render target reuse
- Resource lifetime tracking
- Pass merging
- Pipeline caching
- Bind group reuse
- Shader variant reduction
- Uniform buffer reuse
- Storage buffer reuse
- Selective pass execution

Do not duplicate lighting or post-processing stages.

---

# 25. ALGORITHMIC OPTIMIZATION TOOLBOX

Select algorithms based on measured bottlenecks.

Evaluate:

## Sorting and selection

- Radix sort
- Counting sort
- Partial sorting
- Quickselect
- Binary heaps
- Priority queues

Applications:

- Streaming priorities
- Visible-instance classification
- Transparent object sorting
- Light selection
- LOD scheduling

Avoid full sorting when classification or bucketing is sufficient.

## Spatial algorithms

- BVH
- Morton ordering
- Spatial hashing
- Octrees
- Uniform grids
- Sweep and prune
- Hierarchical bounds

Applications:

- Visibility
- Collision broadphase
- Spatial queries
- Light probes
- Vegetation clusters

## Graph algorithms

- BFS
- DFS
- Portal graph traversal
- Connectivity analysis
- Dependency graphs
- Topological sorting

Applications:

- Interior visibility
- Render pass scheduling
- Asset dependency management
- Navigation

## Parallel algorithms

- Prefix sum
- Stream compaction
- Reduction
- Histogram
- Parallel binning
- Parallel scan

Applications:

- GPU-driven rendering
- Instance processing
- Visibility
- Light clustering

## Sampling algorithms

- Poisson disk
- Blue noise
- Halton sequences
- Sobol sequences
- Stratified sampling
- Importance sampling

Applications:

- Vegetation distribution
- Temporal sampling
- Offline light transport
- Shadow sampling
- Volumetric sampling

Do not introduce algorithms merely because they appear in CLRS or academic literature.

Every algorithm must solve an identified engineering problem.

---

# 26. ADAPTIVE QUALITY AND HARDWARE AWARENESS

Preserve `CINEMATIC_PHOTOREALISM_ULTRA` as an explicit quality-first profile.

Create or refine separate adaptive profiles.

Use actual measured frame time rather than GPU vendor name alone.

Track:

- CPU frame time
- GPU frame time
- Memory pressure
- Visible complexity
- Rendering resolution
- Device thermal behavior only where observable
- XR refresh rate

Implement:

- Frame-time moving averages
- Hysteresis
- Cooldown periods
- Budget-based quality decisions
- Per-system quality controls
- Gradual recovery

Potential adaptive controls:

- Reflection update frequency
- Reflection resolution
- Volumetric sample count
- Shadow update frequency
- Distant vegetation complexity
- Texture streaming priority
- Dynamic render resolution
- Post-processing resolution
- Caustics update frequency

Prioritize preserving architectural geometry, material identity, and near-field visual quality.

Never reduce fog density merely to improve performance unless the implementation's workload actually depends on density.

Do not silently change Ultra.

---

# 27. WEBXR PERFORMANCE AND COMFORT

Treat WebXR as a separate validation target.

Evaluate:

- Stereo frustum union
- Per-eye visibility
- Multiview where supported
- Foveated rendering where supported
- XR-compatible reflections
- XR-compatible transmission
- Pose prediction provided by the runtime
- Frame pacing
- Conservative culling
- Reduced synchronization
- Stable frame submission

Use the existing XR animation loop.

Do not introduce competing animation loops.

Do not assume WebGPU and WebXR integration works on every browser or headset.

Retain a validated WebGL2 XR path when required.

Ensure:

- Correct world scale
- Correct depth perception
- Stable architectural edges
- No stereo mismatches
- No camera restrictions
- No collision regressions

---

# 28. BLENDER OFFLINE PIPELINE

Use Blender to move expensive static computation out of the browser.

Evaluate:

- High-poly modeling
- Low-poly runtime meshes
- Normal baking
- AO baking
- Irradiance baking
- Material baking
- Texture atlas generation
- Lightmap UV generation
- Procedural geometry
- Photogrammetric reconstruction
- Geometry validation
- Material validation
- Reference path-traced renders

Use high-quality offline lighting as a reference for runtime approximations.

After changes affecting static lighting, execute the repository's established bake sequence.

Expected conceptual sequence:

Build → Light trace → Validation checks → Asset registration

Discover and use the actual commands.

Do not invent successful bake results.

Validate atlas compatibility and UV stability.

---

# 29. INSPECTION AND DEBUGGING

Extend existing `?inspect` capabilities where appropriate.

Provide inspection modes for:

- Albedo
- World normals
- Tangent normals
- Roughness
- Metallic
- AO
- Cavity
- Height
- Irradiance
- Direct lighting
- Indirect lighting
- Reflection contribution
- Transmission
- Refraction
- Depth
- Linear depth
- Shadow cascades
- Light probe influence
- Vegetation LOD
- Instance visibility
- Spatial clusters
- Portal visibility
- Overdraw approximation
- Material IDs
- UV channels
- Texture mip levels
- Compute workloads
- Render pass timing

Keep debug modes out of normal visual output.

Do not introduce permanent production overhead for disabled inspection features.

---

# 30. VISUAL VALIDATION

Capture reproducible before/after images from identical camera transforms.

Required locations:

- Main entrance
- Forecourt
- Exterior stone walls
- Copper windcatchers
- Sculpture garden
- Central courtyard
- Pool edges
- Glass entrance doors
- Interior galleries
- Skylight shafts
- Spiral circulation
- Staircases
- Lower floors where modeled
- Distant park viewpoints

Required lighting conditions:

- Morning
- Midday
- Golden hour
- Sunset
- Overcast
- Night

Compare:

- Architectural silhouettes
- Surface roughness
- Material response
- Shadow softness
- Contact shadows
- Reflections
- Refraction
- Indirect lighting
- Atmospheric depth
- Color balance
- Temporal stability

Capture:

- Final color
- Depth
- Normals
- Albedo
- Roughness
- AO
- Irradiance

Use offline Blender reference renders when available.

Do not optimize screenshots at the expense of free navigation.

---

# 31. PERFORMANCE ACCEPTANCE CRITERIA

Use frame-time budgets as engineering targets, not unsupported guarantees.

Desktop target:

- 60 FPS where hardware permits
- Approximately 16.67 ms frame budget

WebXR targets according to headset refresh rate:

- 72 Hz: approximately 13.89 ms
- 90 Hz: approximately 11.11 ms
- 120 Hz: approximately 8.33 ms

Measure actual results.

Report:

- Hardware
- Browser
- Rendering backend
- Resolution
- Quality profile
- Scene location
- Median frame time
- P95 frame time
- P99 frame time
- CPU time
- GPU time where available
- Draw calls
- Triangle count
- Visible instances
- Memory estimates

Do not claim performance improvements without reproducible measurements.

Do not promise identical Ultra quality across all hardware.

---

# 32. IMPLEMENTATION PHASES

## Phase 0 — Discovery

- Repository audit
- Skill discovery
- Architectural dependency mapping
- Capability discovery
- Baseline screenshots
- Baseline profiling

## Phase 1 — Memory and CPU architecture

- Hot/cold data separation
- SoA/AoS/AoSoA selection
- TypedArray buffers
- Allocation reduction
- Static transform optimization
- Worker scheduling
- WASM SIMD where justified

## Phase 2 — Geometry and visibility

- Mesh optimization
- Spatial acceleration
- Portal culling
- Hierarchical LOD
- Instance batching
- Streaming improvements

## Phase 3 — GPU-driven workloads

- WebGPU capability path
- Compute infrastructure
- GPU visibility
- Stream compaction
- GPU vegetation processing
- Indirect rendering where supported
- WebGL2 fallback validation

## Phase 4 — Materials and vegetation

- PBR materials
- Procedural textures
- Normal maps
- Roughness maps
- AO
- Vegetation realism
- Wind animation

## Phase 5 — Light transport

- Baked lighting refinement
- Dynamic relighting
- Shadows
- Interior lighting
- Reflection probes
- Atmospheric lighting

## Phase 6 — Optical surfaces

- Glass
- Refraction
- Transmission
- Water
- Planar reflections
- Caustics
- Fresnel response

## Phase 7 — Final image quality

- Volumetric refinement
- Temporal stability
- Bloom
- Tone mapping
- Color grading
- Anti-aliasing

## Phase 8 — Integration and validation

- Rebuild
- Rebake
- Visual regression tests
- Navigation tests
- Collision tests
- WebXR tests
- Performance benchmarks
- Documentation

Reorder phases only when repository dependencies or profiling evidence justify it.

---

# 33. REQUIRED ENGINEERING DELIVERABLES

Produce:

1. Repository architecture audit.
2. Measured bottleneck inventory.
3. Rendering dependency map.
4. CPU/GPU execution architecture.
5. Data layout decisions and rationale.
6. Capability and fallback matrix.
7. Implemented optimization kernels.
8. Material and texture improvements.
9. Geometry improvements.
10. Vegetation improvements.
11. Lighting improvements.
12. Optical rendering improvements.
13. Before/after screenshots.
14. Depth and material inspection comparisons.
15. Performance benchmark results.
16. WebXR validation results.
17. Remaining limitations.
18. Regression test results.
19. Updated technical documentation.
20. Prioritized future backlog.

For every significant optimization, document:

- Original problem
- Measured baseline
- Selected algorithm
- Alternative approaches
- Implementation
- Visual impact
- CPU impact
- GPU impact
- Memory impact
- Compatibility impact
- Regression risk
- Final measured result

Clearly distinguish implemented, experimentally validated, proposed, unsupported, and deferred work.

---

# 34. DEFINITION OF DONE

A feature is not complete merely because the code compiles.

A feature is complete only when:

- It integrates with the existing architecture.
- It preserves free navigation.
- It preserves collision behavior.
- It preserves WebXR compatibility or has a documented validated fallback.
- It preserves architectural accuracy.
- It improves or maintains the intended visual quality.
- It respects baked lighting contracts.
- It has been visually inspected.
- Its performance cost has been measured.
- Its regressions have been evaluated.
- Its implementation and limitations are documented.

Do not stop after producing a plan.

Perform the actual implementation in controlled, reviewable increments.

Do not fabricate test results, visual comparisons, benchmarks, or supported hardware capabilities.

---

# 35. FINAL VISUAL DIRECTIVE

The final environment must exhibit:

- Physically believable orange stone
- Naturally weathered cream concrete
- Accurate copper windcatcher reflections
- Realistic bronze sculpture surfaces
- Dense but naturally distributed vegetation
- Coherent wind movement
- Physically plausible Tehran sunlight
- Natural skylight illumination
- Deep architectural shadows
- Accurate glass transmission
- Stable water reflections
- Realistic refraction
- Subtle animated caustics
- Atmospheric depth
- Natural material transitions
- Stable temporal rendering
- Unrestricted architectural exploration

Do not make the museum look like a stylized game level.

Do not hide deficiencies behind bloom, fog, darkness, depth of field, or cinematic camera placement.

The architecture, materials, lighting, and optical behavior must remain convincing from arbitrary viewpoints.

Prioritize physical authenticity over decorative rendering effects.

Use SoA, AoS, AoSoA, SIMD, WebAssembly, compute shaders, GPU-driven rendering, hierarchical visibility, physically based materials, and offline baking as engineering instruments rather than mandatory buzzwords.

The final objective is maximum achievable perceptual authenticity through measured, evidence-grounded engineering.