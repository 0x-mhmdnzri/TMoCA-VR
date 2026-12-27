# optimization.md and the data-oriented half of realistic.md

Date: 2026-12-27. This report separates what was **implemented and measured**, what was **evaluated and not adopted**, and what is
**not measurable on this machine**. All numbers come from scripts in `tests/` and from JSON files in `reports/perf/`. Nothing here was
measured on a GPU, a phone or a headset.

## 1. Machine and method

| | |
|---|---|
| Hardware | 8 logical cores, **no GPU** |
| Browser | Chrome 159, headless, ANGLE → Vulkan → SwiftShader (software) |
| Capabilities probed | WebGL2 yes; `EXT_disjoint_timer_query_webgl2` yes (but it times SwiftShader, not a GPU); max texture 8192; WASM SIMD yes; `navigator.gpu` present but **no adapter**; not cross-origin isolated (no `SharedArrayBuffer`); `navigator.xr` present, no device |
| Viewport | 960×540, device pixel ratio 1 |
| Profiles | the software path (the profile this machine selects), and the desktop shader paths forced with `?gpu`, profile 0 |
| Route | `tests/cpu_profile.py`: at each stop, 20 settling frames, then 90 frames (40 on the desktop path), each moving the visitor 0.7 m in total while turning 0.25 rad, so the per-movement work runs every frame |
| CPU tool | CDP sampling profiler at 250 µs: self and inclusive time per function, and the callers of `setSize`; sampling heap profiler at 4 KB |
| Builds | unminified (`vite build --minify false`), so function names survive: baseline `dist-prof-base`, optimized `dist-prof` |

Frame times on this machine are SwiftShader raster times of 1.1–1.7 s and say nothing about a GPU. The numbers that carry over are
**main-thread JavaScript times of specific functions**, because the same code runs on a real device. The device will be faster, but the
ratio holds.

## 2. Measured bottleneck inventory (baseline)

Software path, per frame, baseline build (`reports/perf/cpu-software-before.json`):

| Stop | Median / P95 / P99 frame (ms) | JS total (ms) | of which `sharpen` → `setSize` | `draw` (incl.) | `tend` (incl.) | `cull` | GC | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|
| entry | 1642 / 2824 / 7028 | 120.7 | 102.3 | 14.8 | **0.486** | 0.27 | 0.80 | 573 | 965 k |
| garden | 1402 / 2060 / 6506 | 62.6 | 0.04 | 60.2 | **0.208** | 0.25 | 0.47 | 479 | 903 k |
| court | 1333 / 1738 / 2367 | 18.3 | 0.05 | 15.5 | **0.182** | 0.09 | 0.72 | 669 | 947 k |
| atrium | 1107 / 1467 / 5512 | 60.7 | 47.3 | 10.6 | **0.431** | 0.21 | 0.93 | 483 | 874 k |

Reading the table:

- **Synchronization stalls dominate the JS total.** `WebGLRenderer.setSize` is called only from `sharpen()` → `setPixelRatio`: the
  designed switch from full resolution at rest to reduced resolution while moving. It happens a few times per run, but each canvas
  resize waits for SwiftShader to finish the queued frames, which takes seconds. On a GPU this stall is short. The behaviour is
  intended and was not changed.
- **`draw` is mostly WebGL submission**: `projectObject`, `renderBufferDirect`, `setProgram` and `getParameters`. Five hundred to seven
  hundred draw calls per frame at about 20 µs of JavaScript each.
- **The plant pass `tend()`** was the largest piece of per-frame JavaScript that the project itself owns (0.18–0.49 ms). It looped over
  every plant, composed a matrix and a tint for each one every frame, and, for each of four LOD levels, scanned all of the 100+ instanced
  stands to find the right one.
- **Allocation was already low**: about 0.2–1.7 KB sampled per frame, with GC at 0.5–0.9 ms per frame, mostly from three.js internals.
  The project's own per-frame allocations were small but present. In `main.ts`: two `Vector3`s, a season string built by
  `toArray().slice().map().join()`, a pose string of six `toFixed(4)` values, and three array literals for `.includes()`. In `birds.ts`:
  `home.clone()`, a `new Vector3` and `p.clone()` per bird.

## 3. What was implemented

### 3.1 Plant pass: structure of arrays, static transforms composed once, stand buckets (`src/trees.ts`)

| | |
|---|---|
| Original problem | `tend()` re-composed the same matrix and tint for every plant every frame, and found each plant's stand by scanning all stands, four times per plant |
| Layout chosen | **SoA** for the hot per-plant data: `x`, `z` (`Float64Array`, so the distance tests keep their precision), `flags`, `kind`, `variant`, `farVariant` (`Uint8Array`), and the composed `matrix` (16 floats) and `tint` (3 floats) in `Float32Array`s, the same precision as the GPU buffers they are copied into. `y` is still read from the plant object, because `park.ts` writes ground heights later. When it changes, that plant is re-composed. |
| Lookup | a flat array of stand lists keyed by `(kind × 4 + level) × 16 + variant` |
| Inner loop | copies 16 + 3 floats per visible instance into the `InstancedMesh` arrays, writes the LOD fade straight into the attribute array, and allocates nothing |
| `Math.hypot` → `Math.sqrt` | `tests/simd_cull_bench.mjs` measured `Math.hypot` at about 25× the cost of the `sqrt` form in V8 for this loop. The cull masks are identical, and the largest relative distance difference is 3.7 × 10⁻¹⁶. |
| Alternatives considered | a uniform-grid broadphase (it helps only the desktop view-cone test: XR passes a cone of π and shadow passes cull nothing, so most frames would gain nothing, and instance order would change); WASM SIMD (see §4) |
| **Equivalence** | `tests/plant_equivalence.py` hashes every plant `InstancedMesh` (count, visibility, matrices, tints, LOD fades rounded to 10⁻⁵) at six poses, on both paths, against the baseline build. Leaf-shadow refreshes and glass reflection cubes redraw every plant without view culling on some frames, so each pose has one or two legitimate states. The test therefore collects the states over 30 frames. **Every state of the optimized build appears in the baseline's set, and vice versa where both builds caught it, on both paths at all six poses.** Draw calls and triangles are also identical at every profiled stop. |
| **Result** (software path, 23 stands, inclusive ms per frame) | entry 0.486 → **0.018**; garden 0.208 → **0.035**; court 0.182 → below the sampling resolution; atrium 0.431 → below the sampling resolution |
| Desktop path (129 stands) | entry 23.07 → **3.88** ms per frame (§3.3) |
| Memory | about 24 floats per plant in the garden list (about 100 bytes × the garden count). The Laleh Park grove is a separate static batch and is untouched. |
| Visual impact | none (equivalence above) |
| Compatibility | the same on WebGL2, software and XR; no new API |
| Regression risk | park plants whose height arrives late: handled by re-composing on a change of `y` |

### 3.2 Allocation removal in the frame loop (`src/main.ts`, `src/birds.ts`)

- Scratch vectors replace the per-frame `Vector3`s in walking, the XR door position, and the bird steering and call position.
- Season change detection uses an integer key, not a joined string.
- Pose change detection compares six numbers rounded to 10⁻⁴ (the same resolution as the old `toFixed(4)` strings), stored in a
  `Float64Array`.
- Room lists are module-level `Set`s.
- **Result:** the sampled allocation per frame went down at three of four stops (garden 0.54 → 0.35 KB, atrium 0.54 → 0.18 KB, entry
  1.65 → 1.62 KB; court 1.31 → 1.34 KB, within noise). GC time per frame is within run-to-run noise (0.5–0.9 ms both ways), because the
  remaining allocation is in three.js. This is a hygiene change, not a measurable frame-time win on this machine.

### 3.3 Desktop shader path

With `?gpu`, quality index 0 (the "Ultra" entry), the plant pass has 129 stands instead of 23: two detail levels, close-range blades and
far portraits. That made the old scan far more expensive. Entry only: SwiftShader takes about 45 s per frame on this path, so the run was
cut to 4 settling and 12 measured frames at a 1 ms sampling interval. A first attempt with 40 frames at 250 µs stalled while the profile
was serialized, and was stopped.

| Entry, desktop path | Baseline | Optimized |
|---|---|---|
| `tend()` inclusive, ms per frame | **23.07** | **3.88** (6×) |
| main-thread JS, ms per frame | 104.5 | 58.1 |
| GC, ms per frame | 4.0 | 1.5 |
| draw calls / triangles | 1587 / 7.05 M | 1587 / 7.05 M |

The fall in total JS is larger than the `tend()` saving alone. The rest is in WebGL upload and submission, whose time varies with
SwiftShader stalls, so only the `tend()` row is attributed to this change.

## 4. Evaluated and not adopted

### WebAssembly SIMD for distance and cull (realistic.md §2, optimization.md §5)

No WASM toolchain is installed, so `tests/simd_cull_bench.mjs` assembles an f64x2 kernel by hand. It computes the distance plus the
view-cone test for 13,000 plants, in double precision like the JavaScript. Node 22, median of 15 × 100 passes, with other jobs
running on the machine (absolute times are inflated; ratios are what count):

| Variant | ms per pass | |
|---|---|---|
| JavaScript with `Math.hypot` (the old code) | 9.64 | |
| JavaScript with `Math.sqrt` (adopted) | 0.36 | 27× faster |
| WASM SIMD f64x2 | 0.083 | 4.35× faster than `sqrt` JS; masks identical |

The SIMD kernel is genuinely faster. Adopting it would save about 0.1–0.3 ms per pass, but only on frames where the visitor moves.
That would cost a hand-assembled binary in the source tree, a copy of `y` into WASM memory whenever park heights change, and a second
pass over the mask. After the SoA change, the whole `tend()` costs 0.02–0.04 ms per frame on the software path and 3.9 ms on the SwiftShader desktop path.
Most of that remainder is copying visible instances, not the distance test, so the kernel would buy a fraction of a millisecond. **Not adopted; kept as a measured option.** If a future plant count makes `tend()` matter again, the kernel and its
validation are in the benchmark.

### SoA for birds and particles (realistic.md §1B)

- **Birds:** 4 species × 2 = 8 objects. At this count AoS is the right layout, as optimization.md §4.2 itself says for low counts.
  Only their allocations were removed.
- **Rain and snow (`src/rain.ts`):** 2,600 streaks, integrated entirely in the vertex shader from time and wind. There is no CPU
  integration to vectorize.
- **Grass (`src/grass.ts`):** up to 158² blades, placed on the GPU from a uniform origin. The CPU sets three uniforms per frame.
- **Wind for trees, grass and leaves:** vertex-shader time uniforms. There is no per-plant CPU wind update.
- **Caustics and dust:** fragment shaders in the pool and volume passes.
- **Light probes:** the probe dictionary is read on room changes, not per frame.

The second half of realistic.md assumed CPU-side particle and wind loops. In this project those already run on the GPU, which is
better than SIMD on the CPU.

### Workers and parallel scheduling (§5.1)

The page is not cross-origin isolated, and GitHub Pages cannot send COOP/COEP headers, so there is no `SharedArrayBuffer`. A worker
would have to copy the plant arrays every frame and send the instance buffers back, and that copy is the work that is left. Not adopted.

### WebGPU compute and GPU-driven rendering (§6)

- **Installed three.js 0.180** ships `three.webgpu.js` with `WebGPURenderer` and TSL.
- **This project depends on GLSL patching:** 31 `onBeforeCompile` hooks in 10 files, 20 `ShaderMaterial`s, and a patch to
  `ShaderChunk.shadowmap_pars_fragment` (the PCSS). `WebGPURenderer` compiles node materials and does not run `onBeforeCompile` GLSL
  or ShaderChunk edits, so moving over means rewriting every one of these in TSL.
- **Capability here:** `navigator.gpu` exists, but no adapter is offered, so nothing could be validated.

optimization.md itself says not to force a WebGPU path. **Status: unsupported on this machine, and deferred.** The WebGL2 path stays
the only renderer, and indirect drawing, compute culling and stream compaction stay proposals.

### Visibility and LOD (§8, §9)

These existed and were reviewed, not rebuilt:

- portal and zone culling (`restrictView`, `zones` in `render.ts`, tested by `tests/visibility.mjs`);
- distance thinning of grove tiles by a binary search over height-sorted instances (`thinTiles`);
- three plant LOD levels with dithered fades, and impostor cards for the far trees;
- per-room visibility of context, plants and the basin mirror (`cull`).

There is no measurement showing a visibility bottleneck on the CPU: `cull` takes 0.1–0.5 ms per frame. GPU-side overdraw could not be
measured without a GPU.

## 5. Not measurable here

GPU frame time on real hardware, per-pass GPU costs (shadow, reflection, volume, post), overdraw, GPU memory, WebXR frame timing and
missed deadlines, stereo cost, and phone or headset thermals. The timer-query extension exists on SwiftShader, but it would time a CPU
rasterizer, so no GPU costs are claimed. Of the Cinematic Ultra features added for realistic.md, only the cost structure is given
(`REALISM_12_TECHNIQUES_REPORT.md`, "Cost").

## 6. Regression results

- `npm test` (tsc, routes, visibility, HD queue, motion at 30–144 Hz): pass.
- Plant buffer equivalence on both paths at six poses: pass (§3.1).
- Draw calls and triangles at four stops, before and after: identical.
- `tests/test.py`, `tests/day.py` (solstices, night, overcast, 224 states) and `tests/volume.py` against the final local build: all
  exit 0.

## 7. Backlog, in priority order

1. Measure on a real GPU and headset with `tests/walk_fps.py` (it refuses software renderers) and `tests/cpu_profile.py`.
2. If draw submission (`draw`, 10–60 ms here, about 20 µs per call) proves to be the CPU limit on devices, merge the static
   architectural meshes per material and light-atlas page to cut the 480–670 draw calls.
3. Look at `sharpen()`: drop resolution only after a short period of motion, so that brief nudges do not resize the canvas twice.
4. Revisit WebGPU once the GLSL patches have TSL equivalents, starting with the plant pass as a compute culling job.
