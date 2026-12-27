"""Main-thread CPU profile of the frame loop, per stop, for optimization.md (sections 3 and 31).

This machine has no GPU, so the renderer is SwiftShader. The script measures JavaScript time on the main thread
(sampling profiler, self time per function) and allocation (sampling heap profiler), not GPU time. Build without
minification so the function names are readable:

  npx vite build --minify false --outDir dist-prof
  npx vite preview --outDir dist-prof --port 5193
  python tests/cpu_profile.py --base http://127.0.0.1:5193 --out reports/perf/cpu-<tag>.json [--gpu]

Every frame moves the visitor, so the work that runs on movement (plant LOD, culling, pose) runs every frame."""
from pathlib import Path
from collections import defaultdict
import argparse, json, statistics, math
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--base', default='http://127.0.0.1:5193')
ap.add_argument('--out', required=True)
ap.add_argument('--frames', type=int, default=90)
ap.add_argument('--gpu', action='store_true', help='force the desktop shader paths (?gpu, profile 0)')
ap.add_argument('--stops', default='entry,garden,court,1')
ap.add_argument('--settle', type=int, default=20)
ap.add_argument('--interval', type=int, default=250, help='sampling interval in microseconds (use 1000 for multi-second frames)')
a = ap.parse_args()
IDLE = {'(idle)', '(program)', '(root)'}


def aggregate(profile):
    nodes = {n['id']: n for n in profile['nodes']}
    dt = defaultdict(float)
    times = profile.get('timeDeltas', [])
    for s, d in zip(profile.get('samples', []), times):
        cf = nodes[s]['callFrame']
        name = cf['functionName'] or '(anonymous)'
        url = cf['url'].rsplit('/', 1)[-1]
        key = name if name.startswith('(') else f"{name} {url}:{cf['lineNumber'] + 1}"
        dt[key] += d / 1000
    return dt


WATCH = ('tend', 'flock', 'cull', 'compose', 'draw', 'doors', 'tick', 'listen', 'mow', 'fall', 'reflectGlass', 'sharpen', 'adapt')


def inclusive(profile, frames):
    """Inclusive ms per frame for the watched functions (outermost call only), and the callers of setSize."""
    nodes = {n['id']: n for n in profile['nodes']}
    parent = {c: n['id'] for n in profile['nodes'] for c in n.get('children', [])}
    hits = defaultdict(float)
    for s, d in zip(profile.get('samples', []), profile.get('timeDeltas', [])):
        hits[s] += d / 1000
    incl, callers = defaultdict(float), defaultdict(float)
    for nid, ms in hits.items():
        seen, n = set(), nid
        if nodes[nid]['callFrame']['functionName'] == 'WebGLRenderer.setSize':
            chain, p = [], parent.get(nid)
            while p is not None and len(chain) < 4:
                chain.append(nodes[p]['callFrame']['functionName'] or '(anonymous)'); p = parent.get(p)
            callers[' < '.join(chain)] += ms
        while n is not None:
            name = nodes[n]['callFrame']['functionName']
            if name in WATCH and name not in seen:
                seen.add(name); incl[name] += ms
            n = parent.get(n)
    return ({k: round(v / frames, 3) for k, v in sorted(incl.items(), key=lambda kv: -kv[1])},
            {k: round(v / frames, 3) for k, v in sorted(callers.items(), key=lambda kv: -kv[1])})


def allocations(sampled):
    out = defaultdict(float)
    def walk(n):
        cf = n['callFrame']
        key = f"{cf['functionName'] or '(anonymous)'} {cf['url'].rsplit('/', 1)[-1]}:{cf['lineNumber'] + 1}"
        out[key] += n['selfSize']
        for c in n.get('children', []):
            walk(c)
    walk(sampled['head'])
    return out


with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    p = b.new_page(viewport=dict(width=960, height=540))
    p.set_default_timeout(3600000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:800]) if m.type == 'error' else None)
    p.goto(a.base + ('/?gpu' if a.gpu else '/'), wait_until='commit')
    p.wait_for_function("window.stats && document.querySelector('#meter').hidden")
    device = p.evaluate("""()=>{const gl=document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
    profile_name = p.evaluate("""gpu=>{const q=document.querySelector('#quality');if(gpu){q.selectedIndex=0;q.dispatchEvent(new Event('change'))}
      Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,8,22,9,0),weather:'clear'});environment.wake();return q.options[q.selectedIndex].text}""", a.gpu)
    cdp = p.context.new_cdp_session(p)
    cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': a.interval})
    cdp.send('HeapProfiler.enable')
    result = dict(device=device, profile=profile_name, viewport=[960, 540], frames=a.frames, settle=a.settle, interval_us=a.interval, gpu_paths=a.gpu, stops={})
    for stop in a.stops.split(','):
        # settle: first entry compiles shaders and builds portraits
        p.evaluate("async ([k,n])=>{go(k);for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)}", [stop, a.settle])
        cdp.send('Profiler.start')
        cdp.send('HeapProfiler.startSampling', {'samplingInterval': 4096})
        rows = p.evaluate("""async ([k,n])=>{
          const [x,y,z,a]=stops[k],rows=[];let last=performance.now()
          for(let i=1;i<=n;i++){const t=i/n
            pose(x-.7*Math.sin(a)*t,y,z-.7*Math.cos(a)*t,a+.25*t,0)
            await new Promise(requestAnimationFrame);const now=performance.now();rows.push([now-last,stats.calls,stats.tris]);last=now}
          return rows}""", [stop, a.frames])
        prof = cdp.send('Profiler.stop')['profile']
        heap = cdp.send('HeapProfiler.stopSampling')['profile']
        self_ms = aggregate(prof)
        busy = {k: v for k, v in self_ms.items() if k not in IDLE}
        alloc = allocations(heap)
        ms = [r[0] for r in rows]
        top = sorted(busy.items(), key=lambda kv: -kv[1])[:25]
        result['stops'][stop] = dict(
            frame_ms=dict(median=round(statistics.median(ms), 2), p95=round(sorted(ms)[math.ceil(.95 * len(ms)) - 1], 2),
                          p99=round(sorted(ms)[math.ceil(.99 * len(ms)) - 1], 2)),
            js_ms_per_frame=round(sum(busy.values()) / a.frames, 3),
            gc_ms_per_frame=round(self_ms.get('(garbage collector)', 0) / a.frames, 3),
            sampled_alloc_kb_per_frame=round(sum(alloc.values()) / 1024 / a.frames, 2),
            median_calls=statistics.median(r[1] for r in rows), median_triangles=statistics.median(r[2] for r in rows),
            inclusive_ms_per_frame=inclusive(prof, a.frames)[0], setSize_callers_ms_per_frame=inclusive(prof, a.frames)[1],
            top_self_ms_per_frame=[[k, round(v / a.frames, 3)] for k, v in top],
            top_alloc_kb_per_frame=[[k, round(v / 1024 / a.frames, 2)] for k, v in sorted(alloc.items(), key=lambda kv: -kv[1])[:15]])
        s = result['stops'][stop]
        print(stop, s['frame_ms'], 'js', s['js_ms_per_frame'], 'gc', s['gc_ms_per_frame'], 'alloc kB', s['sampled_alloc_kb_per_frame'], flush=True)
        print('    inclusive', s['inclusive_ms_per_frame'], flush=True)
        print('    setSize from', s['setSize_callers_ms_per_frame'], flush=True)
        for k, v in s['top_self_ms_per_frame'][:6]:
            print('   ', v, k, flush=True)
    result['errors'] = errors
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(result, indent=1))
    b.close()
