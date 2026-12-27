// Does WebAssembly SIMD pay for the plant distance + view-cone test in trees.ts tend()? (realistic.md §2, optimization.md §5)
// No WASM toolchain is installed, so the kernel is assembled here by hand: f64x2 lanes, so the arithmetic stays in
// double precision like the JavaScript it would replace. Run: node tests/simd_cull_bench.mjs [plants]
const n = +(process.argv[2] || 13000) & ~1

// --- a minimal WebAssembly assembler -------------------------------------------------------------
const uleb = v => { const o = []; do { let b = v & 127; v >>>= 7; if (v) b |= 128; o.push(b) } while (v); return o }
const sleb = v => { const o = []; for (;;) { const b = v & 127; v >>= 7; if ((v === 0 && !(b & 64)) || (v === -1 && (b & 64))) { o.push(b); return o } o.push(b | 128) } }
const f64 = x => [...new Uint8Array(new Float64Array([x]).buffer)]
const vec = items => [...uleb(items.length), ...items.flat()]
const section = (id, body) => [id, ...uleb(body.length), ...body]
const str = s => vec([...Buffer.from(s)].map(b => [b]))
const I32 = 0x7f, F64 = 0x7c, V128 = 0x7b
const get = i => [0x20, ...uleb(i)], set = i => [0x21, ...uleb(i)]
const simd = op => [0xfd, ...uleb(op)]
const load = (ptr, i) => [...get(ptr), ...get(i), 0x6a, ...simd(0), 4, 0]          // v128.load align=16
const store = (ptr, i, value) => [...get(ptr), ...get(i), 0x6a, ...value, ...simd(11), 4, 0]
const SPLAT = 20, LT = 73, GT = 74, AND = 78, SQRT = 239, ADD = 240, SUB = 241, MUL = 242
// params: n, px, py, pz, pd, pm (i32), ex, ey, ez, vx, vz, inv, limit (f64)
const P = { n: 0, px: 1, py: 2, pz: 3, pd: 4, pm: 5, ex: 6, ey: 7, ez: 8, vx: 9, vz: 10, inv: 11, lim: 12 }
// locals: i (i32) 13; v128: EX 14 EY 15 EZ 16 VX 17 VZ 18 INV 19 LIM 20 NINE 21 PAD 22 dx 23 dy 24 dz 25 flat2 26 d 27
const L = { i: 13, EX: 14, EY: 15, EZ: 16, VX: 17, VZ: 18, INV: 19, LIM: 20, NINE: 21, PAD: 22, dx: 23, dy: 24, dz: 25, f2: 26, d: 27 }
const splat = (from, to) => [...get(from), ...simd(SPLAT), ...set(to)]
const splatK = (k, to) => [0x44, ...f64(k), ...simd(SPLAT), ...set(to)]
const body = [
  ...splat(P.ex, L.EX), ...splat(P.ey, L.EY), ...splat(P.ez, L.EZ), ...splat(P.vx, L.VX), ...splat(P.vz, L.VZ),
  ...splat(P.inv, L.INV), ...splat(P.lim, L.LIM), ...splatK(9, L.NINE), ...splatK(4.5, L.PAD),
  0x41, 0, ...set(L.i),
  0x02, 0x40, 0x03, 0x40,
  ...get(L.i), ...get(P.n), 0x41, 3, 0x74, 0x4f, 0x0d, 1,                            // if i >= n*8 break  (i32.ge_u)
  ...load(P.px, L.i), ...get(L.EX), ...simd(SUB), ...set(L.dx),
  ...load(P.py, L.i), ...get(L.EY), ...simd(SUB), ...set(L.dy),
  ...load(P.pz, L.i), ...get(L.EZ), ...simd(SUB), ...set(L.dz),
  ...get(L.dx), ...get(L.dx), ...simd(MUL), ...get(L.dz), ...get(L.dz), ...simd(MUL), ...simd(ADD), ...set(L.f2),
  ...get(L.f2), ...get(L.dy), ...get(L.dy), ...simd(MUL), ...simd(ADD), ...simd(SQRT), ...set(L.d),
  ...store(P.pd, L.i, get(L.d)),
  // culled = d > 9 && (dx*vx + dz*vz)*inv < limit*sqrt(flat2) - 4.5
  ...store(P.pm, L.i, [
    ...get(L.d), ...get(L.NINE), ...simd(GT),
    ...get(L.dx), ...get(L.VX), ...simd(MUL), ...get(L.dz), ...get(L.VZ), ...simd(MUL), ...simd(ADD), ...get(L.INV), ...simd(MUL),
    ...get(L.LIM), ...get(L.f2), ...simd(SQRT), ...simd(MUL), ...get(L.PAD), ...simd(SUB), ...simd(LT),
    ...simd(AND)]),
  ...get(L.i), 0x41, 16, 0x6a, ...set(L.i), 0x0c, 0,
  0x0b, 0x0b, 0x0b]
const locals = vec([[1, I32], [14, V128]])
const fn = [...locals, ...body]
const wasm = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
  ...section(1, vec([[0x60, ...vec([I32, I32, I32, I32, I32, I32, F64, F64, F64, F64, F64, F64, F64].map(t => [t])), 0]])),
  ...section(2, vec([[...str('m'), ...str('mem'), 2, 0, ...uleb(1)]])),
  ...section(3, vec([[0]])),
  ...section(7, vec([[...str('cull'), 0, 0]])),
  ...section(10, vec([[...uleb(fn.length), ...fn]]))])
if (!WebAssembly.validate(wasm)) throw new Error('module does not validate')
const memory = new WebAssembly.Memory({ initial: Math.ceil(n * 8 * 5 / 65536) + 1 })
const { cull } = (await WebAssembly.instantiate(wasm, { m: { mem: memory } })).instance.exports

// --- data: a park-sized scatter, as in trees.ts ----------------------------------------------------
const base = new Float64Array(memory.buffer), X = base.subarray(0, n), Y = base.subarray(n, 2 * n), Z = base.subarray(2 * n, 3 * n)
const D = base.subarray(3 * n, 4 * n), Mk = new BigInt64Array(memory.buffer, 4 * n * 8, n)
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
for (let i = 0; i < n; i++) { X[i] = rnd() * 600 - 300; Y[i] = rnd() * 4; Z[i] = rnd() * 600 - 300 }
const ex = 12, ey = 1.6, ez = -3, vx = .6, vz = -.8, fv = Math.hypot(vx, vz), limit = Math.cos(.9)
const jd = new Float64Array(n), jm = new Uint8Array(n)
function scalar() {
  for (let i = 0; i < n; i++) {
    const dx = X[i] - ex, dz = Z[i] - ez, d = Math.hypot(dx, Y[i] - ey, dz); jd[i] = d
    jm[i] = +(d > 9 && (dx * vx + dz * vz) / fv < limit * Math.hypot(dx, dz) - 4.5)
  }
}
function scalarSqrt() {
  for (let i = 0; i < n; i++) {
    const dx = X[i] - ex, dy = Y[i] - ey, dz = Z[i] - ez, f2 = dx * dx + dz * dz, d = Math.sqrt(f2 + dy * dy); jd[i] = d
    jm[i] = +(d > 9 && (dx * vx + dz * vz) / fv < limit * Math.sqrt(f2) - 4.5)
  }
}
const wasmRun = () => cull(n, 0, n * 8, 2 * n * 8, 3 * n * 8, 4 * n * 8, ex, ey, ez, vx, vz, 1 / fv, limit)
function time(f) {
  for (let i = 0; i < 200; i++) f()
  const runs = []
  for (let r = 0; r < 15; r++) { const t = process.hrtime.bigint(); for (let i = 0; i < 100; i++) f(); runs.push(Number(process.hrtime.bigint() - t) / 1e6 / 100) }
  runs.sort((a, b) => a - b); return runs[7]
}
const tHypot = time(scalar), tSqrt = time(scalarSqrt), tWasm = time(wasmRun)
// agreement: masks equal, distances within a few ulp
scalar(); wasmRun(); let maskDiff = 0, maxRel = 0
for (let i = 0; i < n; i++) { if ((Mk[i] !== 0n) !== !!jm[i]) maskDiff++; maxRel = Math.max(maxRel, Math.abs(D[i] - jd[i]) / jd[i]) }
const out = { node: process.version, plants: n, ms_per_pass: { js_hypot: +tHypot.toFixed(4), js_sqrt: +tSqrt.toFixed(4), wasm_simd_f64x2: +tWasm.toFixed(4) },
  speedup_vs_current: +(tHypot / tWasm).toFixed(2), speedup_vs_js_sqrt: +(tSqrt / tWasm).toFixed(2), mask_mismatches: maskDiff, max_relative_distance_error: maxRel }
console.log(JSON.stringify(out, null, 1))
