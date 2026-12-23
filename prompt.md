گرفیفای پروژه رو آپدیت کن و تسکی که بهت دادم با استفاده از مهارت هایی که برات در .agent/skills مشخص کردم انجام بده با کمترین توکن سوزی(سلسله استفاده از مهارت ها باید بگونه ای باشه که برای انجام این تسک کمترین توکن رو مصرف کنی
دیتاست اینجاست
# TMoCA — Extreme Cinematic Photorealism, Environmental Authenticity & Natural Interaction Overhaul

## 1. Role and Responsibilities

Act as a Principal AAA Graphics Engineer, Senior Blender Environment Artist, Photogrammetry Specialist, Architectural Visualization Expert, Physically Based Rendering Engineer, Three.js Architect, WebXR Specialist, and Interaction Motion Engineer.

Your mission is to radically improve the existing Tehran Museum of Contemporary Art digital twin until its visual appearance, environmental behavior, architectural fidelity, and interaction quality become as close to physical reality as technically achievable.

The final product must remain a fully interactive, explorable Three.js and WebXR environment.

Do not replace the interactive experience with prerecorded videos, cinematic sequences, or static rendered images.

---

## 2. Critical Definition of Cinematic Realism

The term "cinematic" in this project refers exclusively to the quality of visual realism, physical accuracy, environmental authenticity, material fidelity, lighting, spatial depth, and perceptual immersion.

It does NOT mean:

- Cinematic videos
- Prerecorded camera sequences
- Animated trailers
- Forced camera movements
- Scripted camera paths
- Movie-style transitions
- Cinematic black bars
- Artificial depth of field
- Excessive motion blur
- Dramatic color grading
- Artificial lens flares
- Stylized environmental effects
- Forced camera framing
- Restricting user exploration

The user must remain in complete control of navigation and exploration.

The environment must look natural from every possible viewing angle, not only from carefully selected cinematic camera positions.

The primary objective is perceptual authenticity.

The visitor should progressively stop perceiving the environment as a computer-generated scene and begin experiencing it as a physical architectural space.

Use the visual quality of next-generation AAA environments, high-end Unreal Engine architectural visualization, and professional photographic rendering as quality benchmarks.

Do not imitate their artistic filters or cinematic presentation techniques.

Reproduce their environmental realism.

---

## 3. Mandatory Local Skill Discovery and Execution

The following skills are already installed inside the project's `.agents` directory.

Before implementing any changes:

1. Recursively inspect the `.agents` directory.
2. Locate the exact directory of every required skill.
3. Read every corresponding `SKILL.md` completely.
4. Inspect the associated `agents`, `scripts`, `references`, `assets`, and `evals` directories where available.
5. Identify supported workflows, executable scripts, prerequisites, and validation mechanisms.
6. Verify compatibility with the installed Blender version and project dependencies.
7. Execute relevant skill workflows rather than merely referencing their names.
8. Record which skills and scripts were actually used.

Do not invent skill commands, capabilities, or script arguments.

The installed skill documentation is the authoritative source for their usage.

### Mandatory Skills

- `blender-asset-qa`
- `blender-camera-framing`
- `blender-core`
- `blender-environment-kits`
- `blender-export-pipelines`
- `blender-game-optimization`
- `blender-image-to-3d`
- `blender-lighting-lookdev`
- `blender-pbr-materials`
- `blender-rendering`
- `blender-texture-baking`

Use all eleven skills where applicable.

If a particular script is incompatible with the installed Blender version, investigate the incompatibility and use a supported alternative.

Do not silently skip a required skill.

---

## 4. Skill Responsibility Matrix

Use the installed skills according to the following intended responsibilities, subject to their actual documented capabilities.

### blender-core

Use as the foundational Blender automation and asset production workflow.

Apply it to:

- Scene inspection
- Geometry processing
- Mesh reconstruction
- Transform normalization
- Scene organization
- Object hierarchy
- Architectural modeling
- Modifier management
- Asset generation
- Blender Python automation

### blender-image-to-3d

Use for photographic reference analysis and image-driven reconstruction.

Apply it to:

- Reference image processing
- Multi-view reconstruction
- Architectural object reconstruction
- Image-to-mesh workflows
- Surface geometry recovery
- Photographic texture projection
- Missing-view reconstruction
- Object silhouette matching

Never represent inferred geometry as directly measured geometry.

### blender-environment-kits

Use for environmental asset production and coherent architectural assembly.

Apply it to:

- Museum surroundings
- Interior architectural components
- Exterior architectural components
- Vegetation
- Urban structures
- Ground surfaces
- Environmental props
- Architectural details
- Modular environment construction

Modular production must not result in visibly repetitive or generic environments.

### blender-pbr-materials

Use to reconstruct physically plausible material behavior.

Apply it to:

- Concrete
- Stone
- Plaster
- Asphalt
- Wood
- Metal
- Glass
- Paint
- Soil
- Vegetation
- Artwork canvas
- Architectural finishes

### blender-lighting-lookdev

Use for physically grounded lighting development and material appearance validation.

Apply it to:

- Architectural illumination
- Natural sunlight
- Skylights
- Halogen-like spotlights
- Global illumination
- Reflections
- Exposure
- Color management
- Material-light interaction

### blender-texture-baking

Use for high-fidelity transfer of surface information into Three.js-compatible assets.

Apply it to:

- Normal maps
- Ambient occlusion
- Height information
- Material channels
- Static indirect lighting
- High-poly to runtime mesh baking
- Surface detail preservation

### blender-rendering

Use to produce high-quality offline reference renders.

Use Blender Cycles where supported to establish a physically grounded visual benchmark for the Three.js runtime.

### blender-camera-framing

Use exclusively for reference-camera calibration, photographic comparison, and visual validation.

Do not use this skill to impose cinematic camera movements or restrict the visitor's perspective.

### blender-export-pipelines

Use to transfer Blender assets into the existing Three.js environment.

Preserve material behavior, geometry, texture fidelity, scale, hierarchy, and metadata.

### blender-asset-qa

Use to inspect and validate every significant generated or modified asset.

### blender-game-optimization

Use to identify runtime bottlenecks and improve rendering efficiency without sacrificing visual fidelity.

Do not use optimization as justification for reducing master asset quality.

---

## 5. Absolute Quality-First Policy

During this development phase, prioritize visual fidelity over arbitrary performance targets.

Do not impose artificial limits on:

- Polygon counts
- Master texture resolution
- Geometry complexity
- Material complexity
- Number of architectural details
- Number of environmental assets
- Offline rendering samples
- Photogrammetry reconstruction density
- Terrain resolution
- Lighting complexity

Maintain a dedicated quality profile:

CINEMATIC_PHOTOREALISM_ULTRA

Preserve full-quality master assets.

Create runtime derivatives only when technically necessary.

Do not automatically downgrade textures, remove geometry, or simplify materials based on device performance in this profile.

However, respect actual browser, GPU, texture-size, memory, and rendering API limitations.

Where a hardware limit prevents direct rendering, implement an appropriate technical solution:

- Tiled textures
- Virtual texturing
- Texture streaming
- Spatial partitioning
- Hierarchical asset loading
- Multi-resolution asset representations
- High-precision rendering
- Separate offline reference rendering

Do not pretend that hardware limitations do not exist.

The requirement is to avoid unnecessary quality compromises, not to ignore physical execution constraints.

---

## 6. Mandatory Existing Environment Audit

Before creating new assets, inspect the complete existing project.

Audit:

- Scene architecture
- Three.js renderer
- WebXR implementation
- Geometry
- Materials
- Textures
- Lighting
- Shadows
- Reflections
- Camera
- Movement system
- Collision detection
- Environmental assets
- Vegetation
- Terrain
- Mountain geometry
- Atmospheric scattering
- Day-night cycle
- Artwork interactions
- Post-processing
- Asset loading
- Existing animations
- Existing transition systems

Identify every visual characteristic that makes the environment appear computer-generated.

Specifically investigate:

- Perfectly flat surfaces
- Excessively sharp architectural edges
- Uniform roughness
- Repetitive textures
- Artificial material colors
- Plastic-looking concrete
- Low-resolution textures
- Incorrect physical scale
- Simplified geometry
- Missing contact shadows
- Unrealistic reflections
- Artificial ambient illumination
- Incorrect light falloff
- Unnatural vegetation
- Missing construction details
- Insufficient environmental depth
- Robotic movement
- Abrupt interaction transitions
- Visible asset-loading transitions

Capture baseline screenshots before making modifications.

Do not rebuild working systems unnecessarily.

Improve the existing implementation without introducing architectural or functional regressions.

---

## 7. Autonomous Photographic Research

Conduct another comprehensive internet research and photographic reference acquisition pass.

Do not rely exclusively on the previously collected dataset.

Research high-resolution photographs of:

- Museum exterior
- Museum interior
- Every documented gallery
- Central spiral ramp
- Architectural curves
- Skylights
- Ceilings
- Flooring
- Walls
- Doors
- Construction joints
- Lighting fixtures
- Artwork frames
- Museum entrance
- Surrounding streets
- Asphalt
- Pavement
- Trees
- Grass
- Surrounding buildings
- Sculpture garden
- Tehran skyline
- Alborz mountain range

Use publicly accessible sources and appropriately licensed photographic material.

Respect source permissions and acquisition restrictions.

Download permitted original-resolution images.

Automatically classify and label every newly acquired reference.

Record:

- Source URL
- Author
- License
- Architectural location
- Spatial level
- Camera angle
- Material category
- Lighting condition
- Geometry reconstruction suitability
- Texture reconstruction suitability
- Confidence level

Use newly acquired photographic evidence to improve actual scene assets.

Downloading images alone does not satisfy this requirement.

---

## 8. Reference-Driven Architectural Reconstruction

Reconstruct the museum according to photographic evidence and available architectural documentation.

Use Blender and the installed image-to-3D workflows to correct inaccurate architectural geometry.

Pay particular attention to:

- Wall thickness
- Floor elevations
- Ceiling heights
- Architectural proportions
- Curved walls
- Ramp curvature
- Skylight geometry
- Roof profiles
- Door dimensions
- Window dimensions
- Structural columns
- Architectural openings
- Surface transitions
- Handrails
- Construction joints

Use parametric curves, Bézier curves, B-splines, NURBS, and appropriate surface reconstruction techniques where necessary.

Do not approximate complex architectural curves using visibly segmented polygons.

Every curved surface must maintain natural silhouette continuity and physically plausible shading.

Compare geometry against multiple reference viewpoints.

Do not optimize geometry for a single camera angle.

Preserve all existing documented interior and exterior spaces.

Complete previously missing spaces using verified references where available.

Keep undocumented architectural interpretations clearly distinguishable from verified reconstruction.

---

## 9. Eliminate Computer-Generated Surface Appearance

Every visible surface must receive individual material and geometric attention.

Real-world surfaces are rarely mathematically perfect.

Reconstruct physically appropriate:

- Micro-bevels
- Surface pores
- Fine scratches
- Material grain
- Subtle edge wear
- Construction seams
- Surface irregularities
- Natural discoloration
- Material transitions
- Small geometric imperfections
- Local roughness variation

Do not add arbitrary dirt, damage, or excessive weathering.

Imperfections must correspond to the actual material, architectural context, and photographic evidence.

Use physical geometry when surface depth affects:

- Silhouette
- Parallax
- Contact shadows
- Light occlusion
- Reflections

Use normal and displacement maps where appropriate.

Do not rely exclusively on flat color textures.

---

## 10. Extreme Multi-Scale PBR Material Reconstruction

Use `blender-pbr-materials` and `blender-texture-baking` to rebuild the material library.

Every significant material must support appropriate physical channels:

- Base color
- Normal
- Detail normal
- Roughness
- Metalness
- Ambient occlusion
- Height
- Displacement
- Specular response
- Anisotropy
- Transmission
- Index of refraction
- Thickness
- Clearcoat where physically appropriate

Develop three independent scales of material detail.

### Macro Scale

- Large color variations
- Architectural material regions
- Natural aging patterns
- Broad surface variation
- Construction differences

### Medium Scale

- Stone grain
- Concrete formwork
- Surface seams
- Wood fibers
- Asphalt aggregate
- Tile patterns
- Material patches

### Micro Scale

- Concrete pores
- Fine scratches
- Microscopic roughness
- Mineral particles
- Paint grain
- Tiny surface irregularities

Use physically meaningful texel density.

Evaluate 4K, 8K, 16K, and higher-resolution master textures where authentic source information justifies them.

Use UDIM workflows and tiled material systems where appropriate.

Do not artificially upscale low-resolution photographs and claim that genuine surface information has increased.

Avoid texture repetition through multi-scale blending and world-space variation.

---

## 11. Physically Accurate Texture Acquisition

Extract material information from photographic references using appropriate image-processing workflows.

Evaluate:

- Perspective rectification
- Multi-view texture projection
- Photometric calibration
- Exposure normalization
- White balance correction
- Semantic segmentation
- Shadow separation
- De-lighting
- Seam correction
- UV optimization
- High-resolution texture baking

Do not permanently bake directional shadows or specular highlights into base-color textures when they conflict with dynamic lighting.

Separate authentic photographic data from synthesized texture completion.

Maintain traceability between source photographs and generated material assets.

---

## 12. Interior Architectural Micro-Detail

Every interior space must appear physically constructed rather than procedurally generated.

Inspect and reconstruct:

- Wall-to-floor connections
- Wall-to-ceiling connections
- Door frames
- Door thickness
- Handles
- Hinges
- Window frames
- Glass thickness
- Baseboards
- Floor joints
- Stone seams
- Architectural recesses
- Ceiling fixtures
- Lighting housings
- Handrails
- Mounting hardware
- Artwork frame depth
- Museum information plaques

Correct visible floating objects, intersecting geometry, impossible structural connections, and missing contact shadows.

Every object must appear physically attached to or supported by its surroundings.

The environment must remain convincing when inspected from close distances.

---

## 13. Exterior Environmental Authenticity

Use `blender-environment-kits` to substantially improve exterior environmental complexity.

Reconstruct the actual visual characteristics of the museum surroundings.

Improve:

- Architectural facades
- Concrete and stone
- Entrance areas
- Roads
- Asphalt
- Road markings
- Curbs
- Pavement
- Trees
- Grass
- Soil
- Surrounding buildings
- Rooftops
- Distant urban structures
- Mountain terrain

Avoid generic environment packs when authentic references are available.

Do not add NPCs, crowds, fictional characters, decorative traffic, or unrelated environmental objects.

The environment itself must communicate realism.

---

## 14. Photorealistic Vegetation

Rebuild artificial-looking vegetation.

Trees must contain physically believable:

- Trunk geometry
- Bark displacement
- Root transitions
- Branch hierarchy
- Secondary branches
- Fine twigs
- Leaf clusters
- Individual leaf geometry where visually justified
- Natural canopy asymmetry
- Leaf orientation variation
- Leaf translucency
- Subsurface scattering approximations
- Natural shadow patterns

Avoid identical tree instances with obvious repeated silhouettes.

Use actual photographs to determine species and visual characteristics where possible.

Grass must contain:

- Natural blade variation
- Height variation
- Color variation
- Density variation
- Directional variation
- Ground interaction
- Physically plausible translucency

Vegetation motion must remain subtle, irregular, and consistent with environmental wind conditions.

Do not create synchronized oscillation across all vegetation.

---

## 15. Photorealistic Asphalt and Ground Surfaces

Reconstruct asphalt and pedestrian surfaces using photographic material references.

Include:

- Aggregate geometry
- Mineral particles
- Asphalt grain
- Natural roughness
- Surface variation
- Subtle surface depressions
- Appropriate road wear
- Physical curb geometry
- Pavement joints
- Road marking thickness
- Natural road marking deterioration where documented

Road markings must appear painted onto real asphalt.

They must not resemble perfectly clean floating geometric strips.

Maintain physically plausible ground contact and shadow behavior.

---

## 16. Extreme Environmental Depth

Preserve and improve the existing geographical depth system.

The exterior must communicate a continuous real-world environment extending many kilometers beyond the museum.

Maintain distinct geographical layers:

- Immediate foreground
- Museum surroundings
- Nearby architecture
- Intermediate urban environment
- Distant cityscape
- Foothills
- Alborz mountain range
- Atmospheric horizon
- Effectively infinite sky

Use actual geographical elevation data where available.

Do not replace distant terrain with flat mountain images.

Preserve:

- Accurate mountain silhouettes
- Geological ridges
- Valleys
- Terrain self-shadowing
- Rock formations
- Seasonal snow
- Natural terrain variation
- Geographically meaningful scale

Maintain exceptionally clean atmospheric conditions in the existing crystal-clear environment profile.

Preserve subtle physically based aerial perspective.

Do not use artificial fog or background blur to conceal missing environmental details.

---

## 17. Physically Based Architectural Lighting

Use `blender-lighting-lookdev` and `blender-rendering` to establish physically grounded lighting reference scenes.

Reconstruct the interaction of light with actual museum architecture.

Evaluate:

- Direct illumination
- Indirect illumination
- Multi-bounce light transport
- Diffuse reflection
- Specular reflection
- Contact shadows
- Light occlusion
- Color bleeding
- Light attenuation
- Surface roughness response
- Architectural shadow patterns

Use physically plausible light intensities and color temperatures.

Reproduce the exact documented positions and directions of:

- Skylights
- Architectural spotlights
- Projectors
- Halogen-like fixtures
- Gallery accent lighting
- Exterior lighting

Do not use excessive ambient lighting to hide incomplete global illumination.

The lighting must reveal architectural and material details rather than conceal them.

---

## 18. Natural Light Beams and Radiance

Preserve and improve the existing volumetric lighting system.

Implement physically plausible:

- Sunlight entering through architectural openings
- Subtle volumetric light shafts
- Projector illumination
- Halogen-like spotlight beams
- Atmospheric scattering
- Light occlusion
- Natural glare
- Controlled highlight diffusion

Every light beam must originate from a corresponding physical light source.

Avoid decorative transparent cone meshes.

Do not make the museum appear filled with smoke.

Visible beams must respond naturally to:

- Light intensity
- Viewing direction
- Participating media density
- Architectural occlusion
- Beam angle
- Distance

---

## 19. Offline Path-Traced Reference Rendering

Use Blender Cycles as an offline visual reference renderer where supported.

Produce high-quality reference renders of representative museum locations.

Include:

- Museum entrance
- Exterior architecture
- Central spiral ramp
- Main atrium
- Individual galleries
- Curved architectural surfaces
- Artwork display walls
- Skylight illumination
- Interior corridors
- Exterior vegetation
- Distant mountain views

Evaluate high sample counts, multiple light bounces, high-quality denoising, and physically grounded color management.

Use these renders as quality references for the Three.js runtime.

Do not substitute offline renders for the interactive environment.

The purpose of Blender rendering is to establish a reference against which real-time rendering deficiencies can be identified and corrected.

---

## 20. Blender-to-Three.js High-Fidelity Asset Pipeline

Use `blender-export-pipelines` to implement a reliable production pipeline.

Evaluate glTF and GLB as primary runtime asset formats.

Preserve:

- Physical scale
- Coordinate orientation
- Object transforms
- Scene hierarchy
- Material assignments
- UV channels
- Vertex normals
- Tangents
- Texture maps
- Geometry detail
- Artwork anchors
- Lighting metadata
- Collision geometry
- Semantic object identifiers

Where Blender shader nodes cannot be represented directly in glTF, bake or reproduce their visual behavior using supported Three.js materials and custom shaders.

Do not assume Blender materials automatically produce identical results in Three.js.

Validate exported assets against their Blender reference appearance.

Preserve `.blend` master files and original texture assets separately.

---

## 21. GSAP Installation and Integration

Install GSAP as a production dependency using the package manager already used by the project.

Inspect the existing package manifest and lockfile before installation.

Use the appropriate command:

```bash
npm install gsap
```

Or:

```bash
pnpm add gsap
```

Or:

```bash
yarn add gsap
```

Do not mix package managers.

Use GSAP as the centralized animation and transition orchestration system where appropriate.

Audit all existing abrupt, inconsistent, or visually mechanical transitions.

Replace unsuitable animation implementations with coherent GSAP-driven transitions.

Do not install GSAP merely to add it to the dependency list.

Integrate it into actual application behavior.

---

## 22. Natural Motion Philosophy

The purpose of motion refinement is to make the platform feel physically natural and responsive.

Do not make the environment feel like a cinematic presentation.

Do not introduce unnecessary animations.

Every movement must have a functional or physically plausible reason.

Prioritize:

- Continuous motion
- Smooth acceleration
- Smooth deceleration
- Natural inertia
- Predictable input response
- Stable frame timing
- Interruption handling
- Natural transition continuity

Avoid:

- Robotic movement
- Abrupt position changes
- Artificial bouncing
- Excessive easing
- Delayed input response
- Elastic camera motion
- Forced camera rotation
- Unnecessary camera shake
- Artificial head movement

Smoothness must not come at the cost of responsiveness.

---

## 23. Player Movement Refinement

Audit the existing first-person movement controller.

Improve:

- Forward movement
- Backward movement
- Lateral movement
- Direction changes
- Acceleration
- Deceleration
- Walking speed transitions
- Movement stopping
- Collision response
- Slope traversal
- Ramp traversal
- Stair traversal where applicable

Use frame-rate-independent movement calculations.

Use physically plausible velocity interpolation, damping, or critically damped spring behavior.

Do not create a new GSAP tween on every animation frame or keyboard input update.

Continuous player locomotion must remain controlled by the simulation and collision system.

Use GSAP for discrete movement-state transitions and controlled non-physical presentation transitions where appropriate.

Maintain immediate response to player input.

Prevent:

- Camera clipping
- Wall penetration
- Movement overshoot
- Unnatural vertical jumps
- Sliding after input release
- Collision tunneling
- Sudden movement speed changes

The visitor must feel like a person walking through a real museum.

---

## 24. Camera Movement Refinement

Improve desktop camera behavior while preserving full user control.

Ensure:

- Natural mouse-look response
- Stable pointer-lock behavior
- Smooth orientation changes
- Consistent sensitivity
- Quaternion-based rotation where appropriate
- No rotation discontinuities
- No artificial camera drift
- No unexpected camera repositioning

Do not use GSAP to delay or override direct mouse-look input.

Do not apply automatic cinematic camera movements.

Do not force the camera to face artworks when selected.

Do not animate the camera simply because the visitor opens an information panel.

In WebXR, never tween or override headset-tracked camera position, orientation, or projection matrices.

Respect native head tracking.

---

## 25. GSAP Animation Architecture

Create a centralized motion orchestration architecture adapted to the existing project.

Evaluate components such as:

- MotionSystem
- AnimationRegistry
- TransitionManager
- InteractionMotionController
- EnvironmentTransitionController
- ArtworkInteractionAnimator
- UITransitionController
- MotionConfiguration
- AnimationLifecycleManager

Centralize:

- Animation durations
- Easing configurations
- Transition policies
- Animation cancellation
- Animation interruption
- Timeline ownership
- Reduced-motion preferences
- Resource cleanup

Use GSAP timelines for coordinated transitions.

Use `gsap.context()` where appropriate for component lifecycle management.

Prevent duplicate timelines and uncontrolled concurrent tweens.

Use explicit animation ownership.

Kill or overwrite conflicting tweens when a new transition supersedes an existing transition.

Ensure animation resources are released when objects, scenes, or UI components are disposed.

---

## 26. GSAP-Driven Interaction Refinement

Use GSAP to improve appropriate discrete interactions.

Examples include:

- Opening artwork information panels
- Closing artwork information panels
- Museum plaque hover feedback
- Artwork selection feedback
- Settings panel transitions
- Environmental control transitions
- Lighting configuration changes
- Weather profile transitions
- Day-night simulation mode changes
- Loading-state transitions
- Scene readiness transitions
- Optional object inspection controls

Transitions must remain restrained and natural.

Use short durations for ordinary interface interactions.

Avoid game-like bounce effects, elastic effects, oversized scale changes, and exaggerated opacity animations.

The interface must feel like a professional museum platform rather than a game menu.

---

## 27. Environmental Transition Smoothness

Improve transitions between environmental states.

Synchronize:

- Sunlight intensity
- Sky luminance
- Atmospheric parameters
- Cloud coverage
- Environmental exposure
- Artificial lighting intensity
- Weather-related material parameters
- Reflection state
- Vegetation wind intensity

Use GSAP to interpolate appropriate presentation parameters smoothly.

Preserve the existing physically based environmental simulation as the authoritative source of astronomical and meteorological state.

Do not tween the sun through physically incorrect positions.

Do not independently animate shadows in ways that contradict actual light direction.

Interpolate physical input parameters and allow dependent systems to update coherently.

Prevent sudden changes in:

- Sky color
- Mountain illumination
- Interior brightness
- Material reflectivity
- Weather appearance
- Exposure

---

## 28. Natural Artwork Interaction

Preserve the existing artwork hotspot and dynamic upload architecture.

Improve the visual appearance of:

- Artwork frames
- Canvas surfaces
- Protective glass
- Wall mounting
- Physical information plaques
- Artwork illumination
- Contact shadows

Use GSAP for subtle interaction feedback and information-panel transitions.

When a visitor selects a painting or its plaque:

- Do not move the camera unexpectedly.
- Do not rotate the visitor automatically.
- Do not interrupt locomotion unnecessarily.
- Do not apply excessive background blur.
- Do not obscure the architectural environment.

The information panel should appear naturally and remain easy to dismiss.

Preserve Persian RTL and English LTR support.

Preserve dynamic artwork replacement without requiring scene reconstruction.

---

## 29. Frame-Rate-Independent Motion

Ensure animation behavior remains consistent across different rendering frequencies.

Validate behavior at:

- 30 Hz
- 60 Hz
- 90 Hz
- 120 Hz
- 144 Hz

Use elapsed time and delta-time calculations appropriately.

Do not make movement speed dependent on frame count.

Prevent excessive simulation jumps after:

- Browser tab suspension
- Asset-loading stalls
- Temporary frame drops
- Window focus changes

Clamp or subdivide simulation time steps where appropriate.

Coordinate GSAP with the existing Three.js render loop.

Avoid redundant rendering loops and unnecessary duplicate update systems.

Use the existing WebXR-compatible animation loop as the authoritative rendering mechanism during immersive sessions.

---

## 30. WebXR Comfort and Physical Presence

Maintain the fully immersive VR experience.

Preserve:

- Native headset tracking
- Correct stereoscopic rendering
- Real-world scale
- Stable spatial positioning
- Accurate controller interactions
- Natural depth perception
- Correct binocular disparity

Never animate tracked headset transforms using GSAP.

Avoid artificial head bobbing in VR.

Avoid forced camera motion.

Provide configurable locomotion comfort options where appropriate.

Ensure world-space information panels remain readable and physically stable.

Visual quality profiles must not introduce unstable frame timing that makes immersive VR unusable.

Keep CINEMATIC_PHOTOREALISM_ULTRA available independently from a practical VR rendering profile.

---

## 31. Photographic Color Management

Use a coherent linear-light and HDR rendering pipeline.

Evaluate:

- Linear working color space
- Correct sRGB texture handling
- HDR environment maps
- Physically based tone mapping
- AgX or appropriate equivalent transforms
- Exposure calibration
- White balance
- Highlight roll-off
- Material color accuracy

Avoid excessive cinematic grading.

Do not use orange-and-teal filters.

Do not oversaturate vegetation or sky.

Do not artificially crush shadows.

Do not use excessive contrast to conceal material deficiencies.

The output must resemble naturally perceived physical reality and professional architectural photography.

---

## 32. Remove Artificial Cinematic Effects

Audit the existing post-processing pipeline.

Disable or substantially reduce effects that make the environment feel artificial.

Specifically evaluate:

- Excessive bloom
- Motion blur
- Depth of field
- Chromatic aberration
- Vignette
- Film grain
- Lens distortion
- Excessive sharpening
- Artificial fog
- Dramatic color grading
- Unnatural lens flares

Retain only physically justified and visually beneficial effects.

The environment must remain naturally sharp, detailed, and readable across the visitor's field of view.

Photorealism must emerge from geometry, materials, lighting, and physical behavior rather than screen-space filters.

---

## 33. Mandatory Asset Quality Assurance

Use `blender-asset-qa` to validate all significant generated and modified assets.

Inspect:

- Mesh integrity
- Invalid geometry
- Non-manifold geometry where inappropriate
- Degenerate faces
- Incorrect normals
- UV quality
- Texture seams
- Material assignments
- Texture resolution
- Physical scale
- Transform consistency
- Missing dependencies
- Export correctness
- Visual artifacts

Perform close-range inspection.

Validate every major asset from multiple angles.

Reject assets that look realistic only from a single viewpoint.

Do not accept broken geometry simply because it is not visible from the initial camera position.

---

## 34. Reference Camera Calibration

Use `blender-camera-framing` to reproduce authentic photographic viewpoints for validation.

Estimate:

- Camera position
- Camera orientation
- Focal length
- Sensor characteristics where available
- Perspective
- Aspect ratio
- Camera elevation

Reproduce the same viewpoint in Blender and Three.js.

Generate comparisons containing:

1. Authentic photograph
2. Previous Three.js implementation
3. Blender path-traced reference
4. Improved Three.js implementation
5. Visual difference analysis

Compare:

- Architectural silhouettes
- Geometry proportions
- Curve accuracy
- Material appearance
- Lighting direction
- Shadow boundaries
- Surface reflections
- Texture fidelity
- Environmental depth
- Color accuracy

Use these comparisons to identify specific implementation deficiencies.

---

## 35. Novel Viewpoint Validation

The environment must remain convincing beyond reference photographs.

Inspect the scene from:

- Unseen camera angles
- Close-range viewpoints
- Oblique viewpoints
- Grazing surface angles
- Low viewpoints
- Elevated viewpoints
- Continuous walking trajectories
- Interior-to-exterior transitions
- Exterior-to-interior transitions
- Different times of day

Validate that geometry, textures, lighting, reflections, and environmental depth remain coherent.

Do not build photographic illusions that collapse when the visitor moves.

This is a fully navigable three-dimensional environment, not a collection of photographic projections.

---

## 36. Continuous Photorealism Improvement Loop

Execute the following workflow repeatedly:

1. Inspect the existing environment.
2. Capture baseline renders.
3. Identify artificial-looking elements.
4. Search for additional authentic photographic evidence.
5. Download permitted references.
6. Classify and label the new references.
7. Reconstruct geometry using the installed Blender skills.
8. Rebuild physically based materials.
9. Bake high-resolution surface information.
10. Calibrate architectural lighting.
11. Produce offline reference renders.
12. Export assets into Three.js.
13. Improve runtime material and lighting behavior.
14. Refine movement and interaction behavior.
15. Integrate appropriate GSAP transitions.
16. Validate against authentic photographs.
17. Inspect novel viewpoints.
18. Identify remaining deficiencies.
19. Repeat the process.

Do not stop after a single improvement pass.

Continue until meaningful improvements are exhausted or a documented technical or evidence limitation is reached.

---

## 37. Implementation Priorities

### P0 — Architectural Authenticity

Correct geometry, architectural curves, proportions, physical scale, and construction details.

### P0 — Material Photorealism

Rebuild material assets, surface detail, texture fidelity, roughness variation, and physical material response.

### P0 — Lighting Authenticity

Correct natural illumination, architectural lighting, shadows, indirect illumination, and reflections.

### P0 — Environmental Depth

Improve exterior scale, geographical depth, vegetation, distant buildings, mountains, and atmospheric clarity.

### P1 — Motion and Interaction

Install and integrate GSAP.

Improve movement-state transitions, interface interactions, environmental transitions, and artwork interaction smoothness.

### P1 — Blender Production Pipeline

Establish a repeatable reference-to-Blender-to-Three.js asset workflow.

### P1 — Validation

Perform photographic comparisons, novel-viewpoint inspection, asset QA, and WebXR validation.

### P2 — Runtime Efficiency

Improve efficiency without destroying full-quality master assets or silently reducing the CINEMATIC_PHOTOREALISM_ULTRA profile.

---

## 38. Required Deliverables

Generate or update the following project documentation and validation artifacts:

- SKILL_EXECUTION_REPORT.md
- PHOTOREALISM_AUDIT.md
- REFERENCE_IMAGE_MANIFEST.json
- ARCHITECTURAL_RECONSTRUCTION_REPORT.md
- MATERIAL_FIDELITY_REPORT.md
- TEXTURE_BAKING_REPORT.md
- LIGHTING_LOOKDEV_REPORT.md
- BLENDER_EXPORT_VALIDATION.md
- ASSET_QA_REPORT.md
- GSAP_INTEGRATION_REPORT.md
- MOTION_ARCHITECTURE.md
- WEBXR_MOTION_VALIDATION.md
- CINEMATIC_PHOTOREALISM_ULTRA.json
- BEFORE_AFTER_COMPARISONS/
- BLENDER_REFERENCE_RENDERS/
- PHOTOGRAPHIC_VALIDATION/
- FINAL_VISUAL_QUALITY_REPORT.md

For every major modification, document:

- Original deficiency
- Supporting photographic evidence
- Skill used
- Implementation approach
- Modified assets
- Validation results
- Remaining limitations

Do not fabricate successful skill executions or visual validation results.

---

## 39. Final Acceptance Criteria

The task is incomplete if:

- The environment still resembles a generic game map.
- Architectural surfaces appear mathematically perfect or plastic.
- Materials lack meaningful micro-detail.
- Textures appear repetitive or artificially generated.
- Lighting lacks physically plausible interaction with materials.
- Architectural curves remain visibly inaccurate.
- Environmental depth remains insufficient.
- Vegetation looks artificial.
- Mountains resemble flat backgrounds.
- User movement feels robotic.
- Interaction transitions remain abrupt.
- GSAP is installed but not meaningfully integrated.
- Camera control becomes delayed or artificially cinematic.
- WebXR tracking is overridden by animations.
- Assets only look convincing from selected viewpoints.
- Installed Blender skills were merely referenced rather than used.
- Visual quality claims are unsupported by rendered comparisons.

The final experience must remain convincing during unrestricted exploration.

The visitor must be able to approach walls, inspect textures, observe architectural curves, look at lighting fixtures, examine artwork frames, walk through galleries, and explore the exterior without immediately recognizing the visual characteristics of a synthetic environment.

---

# FINAL EXECUTION DIRECTIVE

BEGIN IMPLEMENTATION IMMEDIATELY.

Do not return only theoretical explanations, a development roadmap, skill descriptions, or implementation recommendations.

Read and execute the installed Blender skills.

Use Blender as the high-fidelity asset production, material development, reconstruction, rendering, and quality-validation environment.

Use Three.js as the fully interactive runtime rendering engine.

Use GSAP to improve appropriate motion and interaction transitions.

Preserve the existing architecture, artwork system, geographical environment, astronomical simulation, and WebXR functionality.

Do not introduce cinematic videos.

Do not introduce forced camera sequences.

Do not introduce NPCs.

Do not conceal visual deficiencies using artificial post-processing.

Do not sacrifice genuine visual detail for arbitrary performance targets.

Do not confuse smooth motion with delayed input response.

The ultimate objective is not to create an environment that looks like a cinematic game.

The ultimate objective is to create an environment that looks and feels like reality itself.

The visitor should feel physically present inside the actual Tehran Museum of Contemporary Art.

Every surface must feel physically constructed.

Every material must respond naturally to light.

Every architectural curve must appear authentic.

Every environmental element must occupy a believable physical space.

Every interaction must feel natural, immediate, and refined.

MAXIMIZE PHOTOGRAPHIC FIDELITY.

MAXIMIZE ARCHITECTURAL AUTHENTICITY.

MAXIMIZE MATERIAL COMPLEXITY.

MAXIMIZE ENVIRONMENTAL DEPTH.

MAXIMIZE NATURAL INTERACTION.

MINIMIZE PERCEIVED ARTIFICIALITY.

IMPLEMENT. RENDER. COMPARE. CORRECT. REPEAT.
# TMoCA — Extreme Visual Depth, Crystal-Clear Atmosphere & Photorealistic Mountain Reconstruction

## 1. PRIMARY DIRECTIVE

Perform a dedicated, high-fidelity visual overhaul of the existing Three.js environment, focusing exclusively on:

- Extreme visual depth
- Long-distance visibility
- Physically accurate perspective
- Atmospheric clarity
- Expansive sky perception
- Distant environmental detail
- Photorealistic mountain reconstruction
- Geographic accuracy
- Terrain complexity
- Natural horizon composition
- Long-distance rendering quality

The environment must create an extraordinary perception of geographical scale, openness, distance, and physical presence.

When standing outside the Tehran Museum of Contemporary Art, the user must feel surrounded by a vast, continuous, physically believable world extending many kilometers into the distance.

The sky must feel extraordinarily expansive, deep, high, and naturally integrated with the surrounding landscape.

The distant mountains must contain exceptional geological detail, realistic elevation changes, physically accurate silhouettes, and natural surface characteristics.

Prioritize maximum photographic realism.

Do not impose artificial GPU or polygon budgets during this refinement stage.

---

## 2. MANDATORY CURRENT ENVIRONMENT AUDIT

Before modifying the environment, inspect the existing implementation of:

- Perspective camera
- Camera projection matrix
- Camera field of view
- Near and far clipping planes
- Depth buffer precision
- World coordinate system
- Terrain geometry
- Mountain geometry
- Distant building geometry
- Existing sky implementation
- Atmospheric scattering
- Fog configuration
- Cloud rendering
- Sunlight
- Shadows
- Environment maps
- Post-processing
- Texture filtering
- Anti-aliasing
- Level of detail
- Distance-based asset removal
- Rendering resolution

Identify every factor currently reducing the perceived depth of the environment.

Investigate whether the existing scene suffers from:

- Artificially compressed perspective
- Insufficient environmental scale
- Premature far-plane clipping
- Excessive atmospheric fog
- Excessive depth of field
- Low-resolution distant textures
- Simplified mountain silhouettes
- Missing intermediate geographical layers
- Low terrain mesh resolution
- Excessive texture filtering blur
- Premature LOD transitions
- Flat background geometry
- Incorrect horizon placement
- Artificial atmospheric color grading
- Insufficient lighting contrast
- Incorrect camera orientation
- Unstable distant geometry

Capture baseline screenshots before making modifications.

Correct the underlying causes individually.

---

## 3. CRYSTAL-CLEAR TEHRAN ATMOSPHERE

Implement a dedicated environmental profile named:

TEHRAN_CRYSTAL_CLEAR_ULTRA

This profile must represent an exceptionally clean, dry, clear atmospheric condition over Tehran.

Make this profile the default visual presentation mode for the current development phase.

Preserve the existing live weather system as a separately selectable mode.

The crystal-clear profile must feature:

- Extremely high atmospheric visibility
- Very low aerosol concentration
- Minimal Mie scattering
- Minimal urban haze
- Minimal atmospheric contamination
- Minimal horizontal visibility obstruction
- Natural Rayleigh scattering
- Clear distant architectural silhouettes
- Clearly distinguishable mountain surfaces
- High atmospheric transparency
- Natural daylight contrast
- Deep blue sky gradients
- Clean solar illumination

Use the following initial artistic simulation targets where appropriate:

- Horizontal visibility target: 80–150 kilometers
- Cloud coverage target: 0–5 percent
- Artificial global fog: Disabled
- Artificial distance blur: Disabled
- Depth of field: Disabled during exploration
- Atmospheric haze: Minimal
- Volumetric ground fog: Disabled
- Excessive bloom: Disabled
- Chromatic aberration: Disabled
- Vignette: Disabled
- Film grain: Disabled

These are configurable simulation targets and must not be presented as measured live weather conditions.

Maintain physically plausible atmospheric light transport.

Do not completely remove atmospheric perspective.

Even exceptionally clean air produces subtle distance-dependent scattering and contrast attenuation.

---

## 4. EXTREME DEPTH PERCEPTION

Reconstruct the exterior environment as a continuous geographical volume with multiple independently perceivable depth layers.

The user must experience a clear visual separation between nearby objects, surrounding architecture, distant urban structures, foothills, mountain ranges, and the sky.

Implement the following conceptual depth hierarchy.

### Layer 01 — Immediate Foreground

Approximate viewing distance:

0–10 meters

Include maximum physical detail in:

- Asphalt aggregate
- Pavement
- Grass blades
- Tree bark
- Leaves
- Stone surfaces
- Concrete
- Architectural joints
- Ground imperfections
- Contact shadows
- Surface roughness

### Layer 02 — Near Environment

Approximate viewing distance:

10–100 meters

Include:

- Museum architecture
- Surrounding trees
- Public pedestrian areas
- Sculpture garden
- Architectural volumes
- Roads
- Landscaping
- Urban furniture
- Nearby building facades

Preserve realistic silhouettes and detailed surface geometry.

### Layer 03 — Intermediate Environment

Approximate viewing distance:

100–500 meters

Include geographically supported:

- Surrounding urban buildings
- Tree canopies
- Park vegetation
- Urban architectural layers
- Streetscape silhouettes
- Terrain elevation changes

Do not allow the environment to suddenly terminate behind the first row of buildings or trees.

### Layer 04 — Extended Urban Environment

Approximate viewing distance:

500 meters–3 kilometers

Reconstruct:

- Geographically appropriate building massing
- Urban skyline
- Distant vegetation
- Elevation progression
- Architectural density variation
- Appropriate rooftop silhouettes

Preserve sufficient geometric variation to communicate a real metropolitan environment.

### Layer 05 — Distant Urban and Foothill Environment

Approximate viewing distance:

3–15 kilometers

Where geographically visible, reconstruct:

- Distant urban silhouette
- Gradual elevation progression
- Northern Tehran terrain
- Foothill structures
- Intermediate geological formations
- Layered geographical silhouettes

### Layer 06 — Mountain Environment

Use actual geographical distances and elevation data.

Reconstruct visible portions of the Alborz mountain range, including Tochal where supported by actual geographical orientation and visibility.

Preserve meaningful geological surface detail at long distances.

### Layer 07 — Extended Horizon

Reconstruct geographically visible distant terrain, atmospheric horizon, and sky.

All depth layers must blend continuously.

These ranges are conceptual rendering categories, not fabricated measurements of the museum's surroundings.

Never reposition geographically accurate landmarks merely to fit these categories.

---

## 5. PHYSICALLY ACCURATE PERSPECTIVE CAMERA

Completely audit the existing PerspectiveCamera configuration.

The camera must reproduce natural human-scale spatial perception.

Maintain:

- One world unit per meter
- Accurate camera eye height
- Realistic field of view
- Correct perspective projection
- Correct aspect ratio
- Accurate horizon alignment
- Physically meaningful camera movement

Use an initial desktop eye height of approximately 1.65 meters, configurable according to the existing player system.

Evaluate a natural desktop vertical field of view around 55–65 degrees as an initial baseline.

Calibrate the final value against reference photography and display conditions.

Do not artificially increase field of view to create an exaggerated sense of space.

Avoid:

- Fisheye distortion
- Excessively stretched corners
- Artificial architectural elongation
- Unnaturally compressed depth
- Tilt-shift effects
- Artificial perspective distortion

Calculate the horizontal field of view from the actual viewport aspect ratio.

Preserve native WebXR headset projection matrices.

Never override the headset's natural stereoscopic perspective.

---

## 6. LONG-DISTANCE RENDERING PIPELINE

Remove arbitrary short-distance rendering limitations.

The rendering system must support geographically meaningful distances extending beyond the immediate museum environment.

Evaluate rendering ranges of 100 kilometers or more where required by verified geographical visibility.

Do not simply increase the camera far clipping plane without addressing depth precision.

Evaluate:

- Reverse-Z depth buffering
- Logarithmic depth buffering
- Camera-relative rendering
- Floating origin techniques
- High-precision coordinate management
- Multi-frustum rendering
- Separate near-field and far-field rendering passes
- Hierarchical terrain rendering
- Geographic coordinate normalization

Choose techniques compatible with the project's actual Three.js version and rendering backend.

Preserve:

- Close-range depth precision
- Distant mountain stability
- Correct architectural occlusion
- Stable horizon rendering
- Accurate object intersections

Prevent:

- Z-fighting
- Depth buffer flickering
- Distant vertex jitter
- Premature terrain clipping
- Precision loss
- Floating-point instability
- Visible transitions between rendering regions

Near and distant environments must remain spatially coherent.

---

## 7. GEOGRAPHICALLY ACCURATE MOUNTAIN RESEARCH

Conduct a new, dedicated internet research process focused on Tehran's visible mountain environment.

Do not rely exclusively on existing mountain assets.

Search for authentic high-resolution photographs and appropriately licensed geographical elevation data.

Use queries including:

- Tehran Alborz Mountains clear sky
- Tehran Tochal mountain panoramic photography
- Tehran mountains ultra high resolution
- Tehran skyline clear atmosphere
- Tehran mountain range geological details
- Tehran Alborz mountains after rainfall
- Tehran Laleh Park mountain view
- Tehran North Kargar Street mountain view
- Tehran Tochal summit city perspective
- Tehran mountain terrain elevation data
- Tehran topographic elevation map
- رشته کوه البرز از تهران هوای پاک
- نمای کوه های تهران در هوای صاف
- تصاویر با کیفیت کوه های شمال تهران
- نمای توچال از مرکز تهران
- نمای کوه البرز از پارک لاله
- نمای کوه های تهران بعد از باران
- تصاویر پانوراما شمال تهران
- تصاویر هوایی رشته کوه البرز
- نقشه توپوگرافی کوه های تهران
- تصاویر کوه های برفی تهران

Investigate suitable geographical datasets, including:

- Copernicus DEM
- NASA SRTM
- ALOS World 3D
- OpenTopography
- Other appropriately licensed elevation datasets
- Licensed aerial and satellite imagery
- Public geological photography
- Public panoramic photography

Verify licensing and available geographical coverage before acquisition.

Download the highest justified permitted source resolution.

Do not automatically substitute generic mountain geometry when authentic elevation data is available.

---

## 8. MOUNTAIN REFERENCE DATASET

Create a dedicated mountain and atmosphere dataset.

references/geography/
├── mountain-photography/
│   ├── distant-views/
│   ├── medium-distance/
│   ├── geological-details/
│   ├── mountain-silhouettes/
│   ├── winter/
│   ├── spring/
│   ├── summer/
│   └── autumn/
├── terrain-elevation/
│   ├── source-dem/
│   ├── processed-dem/
│   ├── heightmaps/
│   ├── terrain-tiles/
│   └── normal-maps/
├── atmosphere/
│   ├── clear-sky/
│   ├── sunrise/
│   ├── midday/
│   ├── sunset/
│   └── nighttime/
├── urban-horizon/
├── material-references/
├── metadata/
└── validation/

Automatically classify and label newly collected photographs.

Record:

- Original source
- License
- Capture location where supported
- Geographic orientation
- Mountain identification
- Estimated viewing direction
- Season
- Atmospheric visibility
- Time of day when supported
- Lighting condition
- Snow coverage
- Geological characteristics
- Reconstruction suitability
- Confidence level

Preserve original imagery separately from processed derivatives.

---

## 9. TRUE THREE-DIMENSIONAL MOUNTAIN TERRAIN

Reconstruct the mountain environment using real three-dimensional terrain.

Do not use:

- Flat mountain background images
- Painted mountain silhouettes
- Decorative mountain cards
- Generic low-poly mountain meshes
- Random procedural mountain generation as a replacement for geographic geometry
- Disconnected mountain skyboxes

Use real elevation data as the underlying geographical structure.

Implement:

- DEM-based height reconstruction
- Georeferenced terrain meshes
- High-resolution heightmaps
- Adaptive terrain subdivision
- Hierarchical terrain tiles
- Terrain clipmaps
- Curvature-aware terrain processing
- Multi-resolution geological geometry
- Physically scaled height displacement

Preserve actual geographical relationships between:

- Museum
- Surrounding urban terrain
- Foothills
- Mountain valleys
- Mountain ridges
- Mountain peaks
- Distant horizon

Maintain a consistent geographic coordinate system.

Use appropriate coordinate transformations such as WGS84 to a local East-North-Up coordinate system.

Account for Earth curvature where relevant to distant visibility and terrain alignment.

Do not exaggerate mountain elevation or artificially move mountains closer to the museum.

The sense of grandeur must emerge from accurate geographical scale.

---

## 10. EXTREME MOUNTAIN GEOMETRIC DETAIL

The mountains must contain multiple scales of genuine geological information.

### Macro Geological Structure

Reconstruct:

- Main mountain ranges
- Mountain ridges
- Major peaks
- Valleys
- Natural elevation contours
- Foothills
- Large exposed geological formations

Preserve real elevation data and geographically recognizable silhouettes.

### Medium Geological Structure

Reconstruct where supported:

- Secondary mountain ridges
- Rock formations
- Erosion channels
- Natural drainage patterns
- Geological folds
- Rocky outcrops
- Terrain depressions
- Slope transitions

### Fine Geological Structure

Add physically plausible detail through:

- Rock displacement
- Geological normal maps
- Multi-scale surface roughness
- Fractured rock patterns
- Natural stone variation
- Sediment variation
- Rock surface granularity
- Small erosion patterns

Use authentic geological references.

Do not introduce excessive procedural noise that destroys the recognizable Alborz mountain silhouette.

Clearly separate measured terrain from procedural surface enhancement.

---

## 11. ULTRA-HIGH-RESOLUTION MOUNTAIN MATERIALS

Create physically based mountain materials.

Use layered materials representing:

- Exposed rock
- Sedimentary formations
- Dry soil
- Gravel
- Natural mineral deposits
- Sparse mountain vegetation
- Seasonal snow
- Snow-covered ridges
- Shadowed geological cavities

Implement appropriate material channels:

- Albedo
- Normal
- Detail Normal
- Roughness
- Ambient Occlusion
- Height
- Displacement
- Micro-surface variation

Use high-resolution master textures where justified.

Evaluate:

- 8K texture assets
- 16K texture assets
- Multi-tile texture atlases
- Virtual texturing
- Terrain texture streaming
- Triplanar texture projection
- World-space texture mapping
- Slope-dependent material blending
- Elevation-dependent material blending
- Geological feature masks
- Curvature-based material distribution

Avoid:

- Uniform brown mountain surfaces
- Generic gray rock materials
- Excessive texture repetition
- Low-resolution stretched textures
- Artificial snow masks
- Flat mountain shading
- Plastic-looking rock surfaces

Every mountain region must receive appropriate geological material characteristics.

---

## 12. REALISTIC MOUNTAIN SNOW SYSTEM

Where seasonally and geographically appropriate, implement physically plausible mountain snow.

Snow distribution must respond to:

- Elevation
- Slope
- Surface orientation
- Solar exposure
- Seasonal conditions
- Available weather information
- Terrain curvature
- Deposition patterns

Snow must accumulate differently across:

- Flat surfaces
- Mountain ridges
- Shadowed slopes
- Valleys
- Steep exposed rock
- Sunlit surfaces

Implement natural snow boundaries and transitions.

Avoid uniform horizontal white bands across entire mountain ranges.

Provide configurable environmental modes:

- Seasonal Realism
- Clear Summer Mountain
- Clear Winter Mountain
- Snow-Covered Mountain Showcase

The default realistic mode must remain consistent with the selected date and available environmental evidence.

---

## 13. MOUNTAIN LIGHTING AND SHADOWS

Integrate the mountain environment into the existing physical solar lighting system.

All mountain illumination must use the same sun direction and atmospheric state as the museum.

Reconstruct:

- Direct solar illumination
- Diffuse sky illumination
- Terrain self-shadowing
- Ridge shadows
- Valley shadows
- Indirect illumination
- Mountain-scale ambient occlusion
- Atmospheric light attenuation
- Snow reflection where applicable

Mountain slopes facing the sun must exhibit natural brightness.

Opposing slopes must receive physically plausible indirect sky illumination.

Preserve visual readability in shadowed terrain.

Evaluate:

- Terrain horizon maps
- Precomputed terrain occlusion
- Cascaded shadow mapping
- Distance-dependent terrain shadows
- Heightfield-based shadow approximations

Do not rely exclusively on the museum's local shadow map for distant terrain lighting.

Ensure mountain details remain visible during:

- Sunrise
- Early morning
- Solar noon
- Afternoon
- Golden hour
- Sunset

---

## 14. MAXIMUM DISTANT DETAIL PRESERVATION

The user must be able to perceive meaningful geological detail without zooming into the mountains.

Preserve:

- Ridge definition
- Valley separation
- Rock formation boundaries
- Snow patterns
- Geological shading
- Terrain silhouette complexity
- Mountain-to-mountain separation
- Material variation

Use screen-space error evaluation for terrain detail selection.

Preserve geometric features that meaningfully affect the projected image.

Avoid aggressive distance-based simplification.

Use high-quality texture filtering and stable temporal rendering.

Do not add false sharpness through excessive contrast enhancement.

Do not invent visible subpixel details.

Prioritize physically meaningful visual information at the selected display resolution.

---

## 15. DEEP AND EXPANSIVE SKY

Completely redesign the sky perception if the existing implementation feels low, enclosed, flat, or restrictive.

The sky must feel:

- Extremely expansive
- Deep
- High
- Open
- Clear
- Immense
- Naturally luminous
- Physically distant

The user must never feel enclosed inside a small artificial sky dome.

Implement the sky using an effectively infinite-distance atmospheric representation.

Evaluate:

- Fullscreen atmospheric rendering
- Direction-based sky shading
- Physically based procedural sky
- Precomputed atmospheric scattering
- Atmospheric lookup tables
- High-dynamic-range environmental illumination

The sky must have correct rotational behavior and no visible positional parallax.

Do not attempt to create sky depth simply by increasing the radius of a sky sphere.

The perception of atmospheric scale must emerge from physical scattering, horizon composition, celestial positioning, natural luminance gradients, and cloud altitude.

---

## 16. DEEP BLUE SKY COLOR

Reconstruct a realistic, exceptionally clear blue sky.

During clear daytime conditions, the sky should exhibit:

- Deep natural blue near the zenith
- Smooth luminance gradients
- Gradually lighter blue toward the horizon
- Subtle forward scattering near the sun
- Natural atmospheric brightness
- Correct sunlight interaction
- Realistic sky reflections
- Accurate horizon color transitions

Avoid:

- Uniform blue backgrounds
- Neon blue skies
- Artificial cyan horizons
- Excessive white haze
- Oversaturated gradients
- Dark artificial upper gradients
- Visible gradient banding
- Rigid color transitions

Do not implement the sky using a simple interpolation between two RGB colors.

Use physically based atmospheric scattering.

---

## 17. PHYSICALLY BASED ATMOSPHERIC SCATTERING

Evaluate advanced atmospheric rendering techniques, including:

- Bruneton atmospheric scattering
- Hosek-Wilkie sky models
- Rayleigh scattering
- Mie scattering
- Atmospheric transmittance
- Atmospheric extinction
- Aerial perspective
- Multi-scattering approximations
- Ground albedo interaction

Implement a consistent atmospheric model across:

- Museum architecture
- Urban landscape
- Nearby vegetation
- Distant buildings
- Foothills
- Mountains
- Sky
- Clouds
- Sunlight
- Environmental reflections

For the crystal-clear profile:

- Maintain natural molecular scattering.
- Minimize unnecessary aerosol scattering.
- Preserve mountain contrast.
- Preserve skyline visibility.
- Minimize atmospheric whitening.
- Maintain subtle distance-dependent color separation.

Keep the environment physically believable.

The objective is extraordinary atmospheric clarity with convincing geographical depth.

---

## 18. HIGH-ALTITUDE CLOUD REPRESENTATION

The sky must feel exceptionally tall.

Where clouds are enabled, prioritize natural high-altitude cloud formations appropriate to the selected weather condition.

Evaluate:

- Thin cirrus clouds
- High-altitude cloud layers
- Subtle cloud filaments
- Physically plausible cloud distribution
- Volumetric cloud density
- Natural atmospheric illumination

For the crystal-clear profile, keep cloud coverage extremely low.

Allow completely cloudless conditions.

Avoid low, oversized clouds that make the environment feel enclosed.

Clouds must maintain physically plausible apparent scale and altitude.

Cloud movement must correspond to their actual simulated distance.

Preserve a large uninterrupted region of deep blue sky.

---

## 19. NATURAL SOLAR BRILLIANCE

Refine sunlight to produce the sensation of an exceptionally clear day.

Implement:

- High-dynamic-range solar illumination
- Physically plausible solar disk
- Natural sunlight radiance
- Subtle atmospheric glare
- Controlled highlight diffusion
- Accurate material highlights
- Realistic directional shadows

Preserve sharp architectural definition in direct sunlight.

Natural sunlight must reveal:

- Concrete texture
- Stone texture
- Tree foliage
- Asphalt details
- Mountain geology
- Building facade depth
- Ground irregularities

Avoid excessive bloom that reduces long-distance visibility.

Preserve visual clarity around bright regions wherever physically plausible.

Maintain a physically meaningful relationship between sky luminance and solar illumination.

---

## 20. URBAN DEPTH AND DISTANT BUILDING DETAIL

Improve the geographic transition between the museum and the mountain environment.

Reconstruct the visible surrounding urban landscape using available permitted photographic and geographical references.

Preserve:

- Urban building density
- Building height variation
- Roof silhouettes
- Facade color variation
- Geographic elevation
- Natural building separation
- Distant architectural patterns
- Street-level vegetation
- Urban-to-mountain transition

Avoid a large empty gap between nearby museum architecture and distant mountains.

Avoid repeated building blocks that create an artificial skyline.

Distant architecture must retain meaningful visual complexity.

Do not add fictional skyscrapers, arbitrary landmarks, or generic metropolitan environments inconsistent with Tehran.

---

## 21. PARALLAX AND SPATIAL DEPTH

Ensure that the environment exhibits physically correct motion parallax.

When the player moves:

- Nearby surfaces must exhibit strong apparent displacement.
- Trees must move naturally relative to nearby architecture.
- Intermediate buildings must exhibit appropriate reduced displacement.
- Distant buildings must exhibit subtle displacement.
- Mountains must exhibit extremely small positional displacement.
- The effectively infinite sky must exhibit no translational parallax.

Do not attach mountains to the camera.

Do not simulate environmental depth using unrelated background movement.

Every geographical layer must occupy a coherent physical location.

Validate parallax through lateral player movement, forward movement, and camera rotation.

---

## 22. EXTREME DISTANT IMAGE SHARPNESS

Audit and improve the entire image reconstruction pipeline.

Evaluate:

- Native rendering resolution
- Device pixel ratio
- Supersampling
- High-quality spatial anti-aliasing
- Temporal anti-aliasing
- Temporal accumulation
- Anisotropic filtering
- Mipmap generation
- Texture compression quality
- Specular anti-aliasing
- Normal-map filtering
- Geometry edge stability

Provide a CINEMATIC_ULTRA rendering profile with maximum supported rendering resolution.

Support high-resolution reference rendering at:

- 3840 × 2160
- 5120 × 2880
- 7680 × 4320

Use tiled offline rendering where hardware limitations require it.

Do not use low-resolution internal rendering followed by aggressive artificial sharpening as a substitute for genuine image detail.

Prevent:

- Blurry mountain textures
- Excessive temporal softness
- Ghosting
- Distant texture crawling
- Thin geometry shimmering
- Distant silhouette flickering
- Visible resolution changes
- Artificial sharpening halos

---

## 23. REMOVE UNNECESSARY CINEMATIC BLUR

The default interactive environment must prioritize natural visual clarity.

Disable or remove:

- Artificial depth of field
- Background blur
- Tilt-shift effects
- Motion blur
- Radial blur
- Excessive bloom
- Excessive lens flare
- Chromatic aberration
- Artificial lens distortion
- Excessive film grain
- Heavy vignette
- Unnecessary global fog

Do not blur distant mountains or surrounding buildings merely because they are far from the camera.

Use physically plausible atmospheric attenuation to represent distance.

Preserve the sensation of clear human vision across the landscape.

---

## 24. PHOTOGRAPHIC HDR AND EXPOSURE CALIBRATION

Implement high-quality HDR rendering.

Ensure exposure preserves simultaneous information in:

- Bright blue sky
- White clouds
- Sunlit buildings
- Shaded architectural areas
- Green vegetation
- Distant mountain slopes
- Snow-covered peaks

Evaluate:

- Linear light calculations
- HDR intermediate buffers
- Highlight roll-off
- AgX tone mapping
- ACES-style tone mapping
- White balance
- Exposure compensation
- Physically appropriate color management

Avoid crushing mountain shadows into black regions.

Avoid clipping snow surfaces and sky gradients into featureless white regions.

Avoid making distant terrain appear gray due to excessive tone compression.

The final output must resemble a high-quality professional landscape photograph.

---

## 25. DYNAMIC TIME-OF-DAY INTEGRATION

Preserve the existing geographically accurate Tehran time system.

Synchronize:

- Sun position
- Sky illumination
- Mountain lighting
- Mountain shadows
- Urban lighting
- Atmospheric color
- Cloud illumination
- Environmental reflections

Maintain the crystal-clear atmospheric profile through:

### Sunrise

- Warm sunlight reaching mountain peaks
- Natural elevation-dependent illumination
- Subtle atmospheric color gradients
- Detailed shadowed valleys

### Morning

- Clear mountain visibility
- Rich blue sky
- Natural architectural illumination
- Crisp environmental shadows

### Solar Noon

- Maximum natural daytime visibility where conditions support it
- Deep upper sky
- Strong geological detail
- Physically plausible sunlight

### Afternoon

- Progressive terrain shading
- Increased directional definition
- Long-distance visibility
- Warm architectural highlights

### Golden Hour

- Warm mountain illumination
- Detailed shadowed terrain
- Natural solar scattering
- Long geographic shadows

### Sunset

- Physically grounded horizon colors
- Gradual mountain silhouette changes
- Natural twilight illumination

### Night

- Deep atmospheric sky
- Accurate celestial positions
- Natural mountain silhouettes
- Realistic moonlight
- Configurable urban skyglow

Do not use arbitrary color presets that contradict the actual solar position.

---

## 26. VR-SPECIFIC ENVIRONMENTAL DEPTH

Ensure the upgraded geographical environment works correctly in immersive WebXR.

Preserve:

- Correct stereoscopic depth
- Headset-provided projection
- Natural binocular disparity
- Accurate world scale
- Stable distant terrain
- Consistent atmospheric scattering between eyes
- Consistent mountain geometry between eyes

Avoid:

- Incorrect stereo sky rendering
- Fake mountain depth
- Floating horizon surfaces
- Eye-dependent geometry discrepancies
- Independent cloud positions between eyes
- Screen-space effects that disagree between eyes

Do not exaggerate stereoscopic separation to artificially increase perceived mountain depth.

Preserve the physical distance relationships of the reconstructed environment.

---

## 27. GRAPHICS CONFIGURATION

Implement a dedicated configurable environment profile similar to the following conceptual configuration.

Adapt values according to physical validation and the existing renderer.

{
  "profile": "TEHRAN_CRYSTAL_CLEAR_ULTRA",
  "qualityPriority": "MAXIMUM_PHOTOGRAPHIC_FIDELITY",
  "geographicRendering": {
    "enabled": true,
    "realElevationData": true,
    "accurateMountainScale": true,
    "accurateUrbanElevation": true,
    "preserveGeographicDistances": true
  },
  "atmosphere": {
    "mode": "SIMULATED_CRYSTAL_CLEAR",
    "visibilityTargetKm": 120,
    "cloudCoverage": 0.02,
    "globalFog": false,
    "groundFog": false,
    "rayleighScattering": true,
    "mieScattering": "LOW",
    "aerialPerspective": "SUBTLE",
    "urbanHaze": "MINIMAL"
  },
  "terrain": {
    "quality": "CINEMATIC_ULTRA",
    "realElevation": true,
    "adaptiveSubdivision": true,
    "geologicalDetail": "MAXIMUM",
    "preserveSilhouette": true,
    "seasonalSnow": true,
    "terrainSelfShadowing": true
  },
  "rendering": {
    "floatingOrigin": true,
    "highPrecisionDepth": true,
    "maximumAvailableAnisotropy": true,
    "nativeResolution": true,
    "preserveDistantDetail": true,
    "dynamicResolution": false
  },
  "camera": {
    "eyeHeightMeters": 1.65,
    "initialVerticalFovDegrees": 60,
    "depthOfField": false,
    "motionBlur": false,
    "artificialDistortion": false
  },
  "postProcessing": {
    "vignette": false,
    "filmGrain": false,
    "chromaticAberration": false,
    "backgroundBlur": false,
    "controlledBloom": true,
    "hdr": true
  }
}

This configuration represents the requested visual behavior.

Do not assume these properties exist natively in Three.js.

Implement the necessary systems behind the configuration.

---

## 28. MANDATORY VISUAL VALIDATION

Create repeatable visual comparisons between the previous and upgraded environment.

Capture representative exterior viewpoints at identical camera positions, resolution, and time of day.

Evaluate:

- Perceived environmental depth
- Sky height perception
- Atmospheric clarity
- Mountain silhouette accuracy
- Mountain geological detail
- Terrain elevation progression
- Urban skyline complexity
- Long-distance image sharpness
- Shadow consistency
- Motion parallax
- Horizon stability
- Color accuracy

Validate at multiple viewing distances and camera orientations.

Produce comparisons at native 4K resolution where supported.

Include 100-percent cropped inspection views of:

- Mountain peaks
- Mountain ridges
- Geological surfaces
- Snow boundaries
- Distant buildings
- Horizon transitions
- Tree silhouettes
- Sky gradients

Verify that detail remains stable during continuous camera movement.

Do not optimize exclusively for static screenshots.

---

## 29. STRICT PROHIBITIONS

Do not implement:

- Flat mountain background images
- Generic mountain polygons
- Random fictional mountain formations
- Artificially enlarged mountains
- Artificially compressed geographic distances
- Low-resolution terrain textures
- Low-altitude oversized clouds
- Uniform blue sky backgrounds
- Artificially blurred distant scenery
- Excessive atmospheric whitening
- Dense global fog
- Unnecessary background haze
- Artificial horizon glow
- Excessive distance-based asset removal
- Visible LOD transitions
- Fake depth through exaggerated FOV
- Mountains attached to the camera
- Artificial image sharpening artifacts
- NPCs or decorative crowds

Do not sacrifice geographical accuracy to create artificial visual grandeur.

---

## 30. FINAL ACCEPTANCE CRITERIA

The work is incomplete if:

- The environment feels enclosed.
- The sky appears low or artificial.
- Mountains resemble flat background illustrations.
- Distant terrain lacks meaningful geological detail.
- Mountain silhouettes contradict available geographic evidence.
- The horizon appears artificially close.
- The environment lacks intermediate geographical depth.
- Distant buildings appear unnecessarily blurry.
- Atmospheric haze obscures mountain detail in crystal-clear mode.
- Terrain geometry becomes unstable during movement.
- Mountains visibly shift with camera translation incorrectly.
- Exterior rendering terminates prematurely.
- The sky appears disconnected from the lighting system.
- The geographical environment looks like a small artificial game map.

The completed environment must communicate:

- Vast geographical scale
- Extraordinary atmospheric clarity
- Deep and expansive blue skies
- Exceptional long-distance visibility
- Highly detailed mountain geometry
- Natural atmospheric perspective
- Convincing physical distance
- Continuous environmental depth
- Photographic landscape realism

---

# FINAL EXECUTION DIRECTIVE

Begin implementation immediately.

This is a dedicated geographical and environmental depth reconstruction task.

Do not return only theoretical explanations, suggestions, configuration examples, or a development roadmap.

Inspect the existing Three.js environment.

Research authentic Tehran mountain photography.

Acquire permitted geographical elevation data.

Reconstruct the visible Alborz mountain terrain.

Increase geological surface complexity.

Rebuild the distant urban environment where necessary.

Correct camera perspective and depth-buffer precision.

Implement physically grounded atmospheric scattering.

Create an exceptionally clean and transparent daytime atmosphere.

Develop an expansive, deep, naturally illuminated blue sky.

Preserve genuine long-distance detail.

Validate the results against authentic geographic and photographic references.

Do not stop after changing the fog configuration or replacing the sky color.

Do not stop after adding a decorative mountain background.

Reconstruct the actual three-dimensional geographical environment.

The final experience must feel like standing outside the real Tehran Museum of Contemporary Art on an exceptionally clear day, looking across a vast metropolitan landscape toward the highly detailed Alborz mountain range beneath an immense, beautifully clear blue sky.

MAXIMIZE GEOGRAPHICAL DEPTH.
MAXIMIZE ATMOSPHERIC CLARITY.
MAXIMIZE DISTANT TERRAIN DETAIL.
MAXIMIZE PHOTOGRAPHIC FIDELITY.
PRESERVE REAL-WORLD SCALE.


# TMoCA-VR — Cinematic realism round (engineered prompt)

Paste everything below the line into a new Claude Code session opened in `TMoCA-VR/`.

---

# ROLE
You are a senior real-time rendering engineer and architectural-visualization technical artist working on
**TMoCA-VR**: a Three.js 0.180 + TypeScript + Vite WebGL2/WebXR reconstruction of the Tehran Museum of
Contemporary Art, with Python pipelines (`pipelines/`) and Blender/Cycles used only as an offline diagnostic.

# READ FIRST (mandatory, before any edit)
1. `AGENT.md` and `../TMoCA-Dataset/AGENT.md` if present. Its rules override this prompt.
2. `README.md` (run, bake, test and HD-map procedures).
3. `reports/FINAL_PHOTOREALISM_REPORT.md`, `reports/MATERIAL_AUDIT.md`, `reports/validation.md`,
   `reports/TREE_RECONSTRUCTION_REPORT.md`, `reports/GRASS_RECONSTRUCTION_REPORT.md`,
   `reports/TEXTURE_QUALITY_REPORT.md`, `reports/ARCHITECTURAL_LIGHTING_REPORT.md`,
   `reports/REFERENCE_RENDER_VALIDATION/README.md`, `reports/geometry.json`.
4. The reference photos: `../TMoCA/` (17 themed folders + `index.csv` with source URLs) and
   `../TMoCA-Dataset/original/` (JSON sidecars with licences).

# HARD CONSTRAINTS (from AGENT.md; never break them)
- Photographs are **reference only**. Never project them, crop them or bake them into a texture.
  Comparison imagery stays local and gitignored.
- Generated or upscaled texture detail is not evidence. Procedural is fine, but label it as procedural.
- Light levels, lamp data, colour temperatures and weather are **settings**. Never call them measured.
- Don't promote inferred geometry to measured. Update `INFERRED_GEOMETRY_REGISTRY.json` / `geometry.json` confidence.
- After moving any static geometry or lamp: rebake (`npm run build` → serve dist on 5186 →
  `python pipelines/light.py trace` → `tests/check_light.py` → `inventory.py` → `registers.py` → build).
  The lightmap atlas has 64 rows free; budget for that.
- Keep the software path (`src/device.ts`, SwiftShader) working. Every new effect needs a cheap or off fallback.
- No external runtime CDNs. `masters/` and dataset binaries stay out of git.
- Real artworks and recognizable sculptures stay absent. Artwork placeholders stay `placeholder:true`.
- Every claim in a report must be something you ran or looked at. Say plainly what you could not check.

# WHAT ALREADY EXISTS (don't rebuild it, extend it)
Solar/lunar sky with live weather (`environment.ts`, `daylight.ts`, `astro.ts`); a ray-marched volumetric
pass with HG phase, sun shadow map, lamp cones and bloom (`volume.ts`); a 12-source baked GI atlas
(`relight.ts`, `light.py`); 579 lamps in one registry (`fixtures.ts`, 2700/3000 K, accent/wide/ground/globe);
procedurally grown trees with leaf transmission, hierarchical wind and LODs (`trees.ts`, `nature.ts`);
GPU grass tufts (`grass.ts`); procedural PBR maps (`pipelines/textures.py`, 1024 px, HD 2048 px under
Cinematic Ultra); synthesized sound (`sound.ts`); the `?inspect` debug views; and the `matchview.py` metrics.

# THE GAPS THIS ROUND MUST CLOSE (from the reports and the code, in priority order)

## P1 · Glass (currently fake)
Today `glass` in `src/build.ts` is `MeshStandardMaterial` at opacity .22. It has no refraction or Fresnel,
and the audit admits that "metalness is a trick".
- Replace it with `MeshPhysicalMaterial`: `transmission` 1, `ior` 1.52, a real `thickness` (8–10 mm single
  pane, double-glazing where the photos show it), `attenuationColor` slight green and `attenuationDistance`
  tuned to visible edge tint, `roughness` ≈ 0.02 plus a faint smudge/dust roughness map, and specular
  Fresnel from the IOR. Remove the metalness hack.
- Reflections: sky/environment probe per zone (PMREM from the existing sky) so façade glazing reflects
  the sky, the trees and the sun glint. Keep a cheap path on software.
- Sun glints on the glass and on the copper scoop panels must read under bloom without blowing out.
- Use **threejs** for the material/transmission pass and **prototype** for an isolated A/B test page first.

## P2 · Water and the oil pool
The court basin uses a flat `water` material (roughness .3). The oil pool is a 512 px `Reflector`,
available only on high profiles.
- Court/garden water: a shader with IOR 1.33, Fresnel blend between reflection and refraction, screen-space
  refraction of the basin floor, depth-based absorption (clear → blue-green), wind-driven normal ripples
  using the existing `wind` uniform from `nature.ts`, a darker wet rim, and a cheap animated caustic
  pattern projected on the basin floor and nearby walls (sun direction from `environment.ts`).
- Oil pool (photos in `06 - حوض روغن و پای رمپ`): near-mirror, very low roughness, darker absorption,
  a slow viscous ripple only. Raise the `Reflector` resolution under Cinematic Ultra (≥1024) and blur it
  by roughness. Keep it planar, because the photos show a flat mirror.
- Rain (`rain.ts`) should add ripple rings to every water surface.

## P3 · Birds (missing entirely)
Use **game-studio** patterns for the agent/state architecture.
- Species that fit Tehran parks: house sparrow, common myna, feral pigeon, hooded crow (state these as
  plausible, not observed at the museum, unless a photo in `../TMoCA/` shows them).
- One `InstancedMesh` per species with a vertex-animated wing/flap cycle (GPU, no skeleton).
- Flight: boids (separation/alignment/cohesion) with obstacle avoidance against the building's height field.
- Perching state machine: approach → flare (wings spread, tail fanned, speed drops) → land on a real
  twig point sampled from `trees.ts` branch data → hop along the branch / peck / preen → take off on
  disturbance (visitor within ~4 m, or a loud footstep from `sound.ts`).
- On landing and take-off the twig must deflect and spring back through the existing wind bend.
- Only by day and in fair weather, fewer in winter, none on software path or under a budget switch.
- Add birdsong and wing-flap sound with **create-sound**, positioned in 3D and quieter indoors.

## P4 · Interior halogen accent light
Lamps exist (12°/24° accents at 3000 K) but have no beam profile.
- Add IES-like or authored 1D/2D angular profiles per `KIND` (a hard-edged core, a soft halo, a slight
  scalloping on the walls). Use `SpotLight.map` or a custom falloff, and keep `fixtures.ts` as the single
  source of truth.
- The lamp heads get a small emissive lens with bloom, plus light dust motes inside accent cones (`volume.ts`
  already has dust; tie the density to the cone).
- Darker ambient and brighter pools on the works: a gallery contrast ratio around 3:1 to 5:1 (a setting,
  not a measurement). Fix the "gallery 7 wall remains bright" clipping from FINAL_QUALITY_REPORT.

## P5 · Light shafts (badgir scoops) and sun
- Check that the sun shafts from each roof scoop / clerestory land on the floors and the ramp at the right
  angle for the date/time (tests/day.py). God rays are already there; add dust motes in the shafts and
  a warm bounce patch on the concrete under each beam (baked GI covers diffuse; add a small
  live fill-light per lit patch if needed).
- Fix the remaining "curved atrium wall mottling" (bake resolution / seam issue). Find its cause
  before you tune anything.
- Add contact shadows / ambient occlusion: GTAO or SSAO via a small custom pass (no new CDN), off on
  software.

## P6 · Materials at close range
Textures are 1024 px with visible repetition (rubble, lawn). Wood, zinc, steel and frames are flat colour.
- Run `pipelines/textures.py 4096 masters/textures`, then add: stochastic / hex-tiling or a detail-map
  blend to break the repetition on long walls and lawns; macro colour variation per concrete pour;
  rain streaks and dirt under ledges (world-space, using a cavity or the height field); worn paths on
  floors and stair nosings along `reports/routes.json`.
- New procedural maps for wood (rail, skirting), zinc (patina, standing-seam wear), brushed steel
  (anisotropy on handrails) and frames.
- Use **blender-skills** to bake cavity/AO/curvature masks from the exported study `.blend` to drive the
  dirt. All of it stays procedural and labelled as such.

## P7 · Vegetation polish
Known weaknesses: cards readable at arm's length, visible LOD pops, eight base shapes, pine crowns too sparse.
- Dither or cross-fade between the LOD levels; add more seed variation (≥24 variants); fuller pine crowns
  that start lower; leaf front/back colour and a few dry leaves; geometry leaves inside ~3 m.
- Grass: actual worn and bare patches (geometry density, not only colour), clover and weeds,
  wind waves that travel across the lawn.
- Leaf shadows: dappled moving shadows on the paving (already shadow-casting; check they move with wind).

## P8 · Camera and cinematic grade
No depth of field, vignette, grain, motion blur or eye adaptation yet (`environment.ts` has a static per-zone `exposure()`).
- Add a "Cinematic" post stack (desktop only, off in XR unless comfortable): smooth eye adaptation when
  walking from forecourt to atrium, subtle vignette, film grain, mild chromatic aberration, bokeh DOF with
  the focus taken from the centre ray (the artwork focus ray already exists), optional per-object motion blur.
- Keep ACES or switch to AgX/Neutral only after an A/B on the reference views.

## P9 · Measure the improvement properly
SSIM ≈ 0.25 and LPIPS ≈ 0.7 today, with unregistered hand-placed cameras, so the metrics say little.
- Register the comparison cameras for photos 15, 22, 114 and 9501 by hand-picked point pairs (corners,
  column edges) and solvePnP, as the README of REFERENCE_RENDER_VALIDATION suggests. Store the cameras.
- Re-run `pipelines/matchview.py` on a **real GPU** (not SwiftShader) before and after every priority
  above. Report deltas honestly, including "no change".
- Use **video-understand** and **video-frames** only on walkthrough videos whose licence allows local
  reference study: extract key frames for the timing of light movement, water motion and bird
  behaviour. Record their URLs in `reports/sources.json`, keep the frames local, never use them as textures.

## P10 · Cinematic film output (after P1–P8)
- Record camera paths through the signature shots: descending the spiral ramp, looking up into a scoop,
  a low shot across the oil pool, a bird landing in the sculpture garden, sunset on the façade glass.
- Hero frames in Cycles from the study `.blend` (**blender-skills**), real-time captures from the build,
  edited with **remotion-best-practices** (or **hyperframes**). Ambient bed from **create-sound**,
  optional narration via **speech** and subtitles via **transcribe**. Credits list every licence from
  `ASSET_LICENSE_REGISTRY.json`. Keep it private until rights are cleared, as the README says.

# SKILLS NOT TO USE HERE
- **godot-development**: the project is Three.js. Don't port it.
- **cad / sdf / cadquery-skills**: geometry is generated procedurally from plan 87 in `src/build.ts`.
  Use them only to check a profile (scoop or vault arc) and feed numbers back into `build.ts`, never to
  replace the pipeline.
- **blender-image-to-3d**: only for generic, non-identifiable props (benches, bins, lanterns). Never
  for the sculptures or the artworks.
- **frontend-design / design-taste-frontend**: only if the settings menu (M) needs new controls for
  the features above.

# WORKING METHOD
- One priority per commit, in order P1 → P9. For each: read the code involved, state the plan in 3–5 lines,
  implement it, give it a software fallback, add a quality-profile switch in `render.ts` budgets, then verify.
- Verify each one in the browser on port 5186 with `?inspect` views and before/after screenshots at the
  same stops (atrium, oil hall, gallery 5/9, entrance, court, garden). Run `npm test`, `tests/test.py`,
  `tests/day.py` and `tests/volume.py`, plus `check_light.py` after any rebake.
- Performance: record frame time per stop on a real GPU, keep 60 fps at 1080p on the default profile,
  and spend the rest only in Cinematic Ultra. XR budget stays at 72/90 fps.
- Update the matching report (or add `GLASS_AND_WATER_REPORT.md`, `FAUNA_REPORT.md`,
  `POST_PROCESSING_REPORT.md`) and `MATERIAL_LIBRARY.json`, written in the existing plain, factual style.
- Stop and ask if a change would need a photo as a texture, new licensed assets, or a claim of measurement.
