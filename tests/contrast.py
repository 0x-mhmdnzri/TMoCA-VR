"""Gallery accent contrast: wall light where each work hangs against the same wall about a metre beside it.
Artworks are hidden, so both samples are the same wall finish and the ratio is a ratio of incident light.
The scene is rendered into a float target, so values are linear and before tone mapping, bloom and grade.
Lamps are a setting (prompt P4 target 3:1 to 5:1 is a setting too), so this checks the setting, not a measurement.
Run against Vite on 5186: python tests/contrast.py [--gpu] [--night|--day] [--url=http://127.0.0.1:5191]"""
from playwright.sync_api import sync_playwright
import json, math, statistics, sys

gpu = '--gpu' in sys.argv
url = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--url=')), 'http://127.0.0.1:5186')
when = 'Date.UTC(2026,11,20,17)' if '--day' not in sys.argv else 'Date.UTC(2026,11,20,8,40)'
label = 'day' if '--day' in sys.argv else 'night'
slots = json.load(open('reports/ARTWORK_SLOTS.json', encoding='utf-8'))['slots']
slots = [s for s in slots if s.get('isEnabled', True)]
if '--quick' in sys.argv: slots = slots[:3]

JS = """async ([s, W, H]) => {
 const v = (x,y,z) => camera.position.clone().set(x,y,z)
 const q = camera.quaternion.clone().set(s.rotation[0], s.rotation[1], s.rotation[2], s.rotation[3])
 const p = v(...s.position), n = v(0,0,1).applyQuaternion(q), t = v(1,0,0).applyQuaternion(q)
 let eye = null, g = null
 // Stand back far enough that both side samples are in view; narrow rooms fall back to closer stands.
 for (const side of [1, -1]) { for (const back of [4, 3.2, 2.6]) {
  const e = p.clone().addScaledVector(n, side * back), f = floor(e.x, e.z, p.y - 1.62)
  if (f) { eye = e; g = f; if (side < 0) { n.negate(); t.negate() } break } } if (g) break }
 if (!g) return {id: s.id, skipped: 'no floor in front of the wall'}
 const d = p.clone().sub(v(eye.x, g.y + 1.65, eye.z))
 pose(eye.x, g.y, eye.z, Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z)))
 await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
 camera.updateMatrixWorld(true)
 return {id: s.id, gallery: s.galleryId, width: s.widthMeters, eye: [eye.x, g.y, eye.z], points: [
   p.toArray(),
   p.clone().addScaledVector(t, s.widthMeters / 2 + 0.9).toArray(),
   p.clone().addScaledVector(t, -s.widthMeters / 2 - 0.9).toArray()]}
}"""

SAMPLE = """async ([points, W, H]) => {
 const old = renderer.getRenderTarget()
 const rt = window.__target
 renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(old)
 const px = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px)
 const lum = (x, y) => { const i = 4 * (y * W + x); return 0.2126 * px[i] + 0.7152 * px[i+1] + 0.0722 * px[i+2] }
 return points.map(a => {
  const c = camera.position.clone().set(a[0], a[1], a[2]).project(camera)
  if (c.z > 1 || Math.abs(c.x) > .95 || Math.abs(c.y) > .95) return null
  const cx = Math.round((c.x + 1) / 2 * (W - 1)), cy = Math.round((c.y + 1) / 2 * (H - 1)); let sum = 0, k = 0
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { sum += lum(x, y); k++ }
  return sum / k })
}"""

SETUP = """([W, H]) => {
 // three is bundled and not exported, so borrow the render target class from the sun's shadow map.
 let RT = null
 scene.traverse(o => { if (!RT && o.isLight && o.shadow && o.shadow.map) RT = o.shadow.map.constructor })
 if (!RT) throw new Error('no render target class found')
 const t = new RT(W, H, {type: 1015 /* FloatType */, depthBuffer: true})
 t.texture.colorSpace = ''
 window.__target = t
 camera.aspect = W / H; camera.updateProjectionMatrix()
 return true
}"""

W, H = 320, 240
results = []
with sync_playwright() as pw:
    args = [] if gpu else ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
    b = pw.chromium.launch(channel='chrome', headless=True, args=args)
    p = b.new_page(viewport=dict(width=W, height=H)); p.set_default_timeout(600000); errors = []
    if not gpu:
        p.add_init_script("const o=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(x){return x===37446?'Test GPU':o.call(this,x)}")
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*open-meteo*/**', lambda r: r.abort())
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
    p.evaluate("([t])=>{Object.assign(environment.settings,{mode:'manual',ms:eval(t),weather:'clear',lights:'on'});environment.wake()}", [when])
    p.evaluate("()=>{const a=document.querySelector('#art');a.checked=false;a.onchange()}")
    p.evaluate(SETUP, [W, H])
    for s in slots:
        r = p.evaluate(JS, [s, W, H])
        if 'skipped' in r:
            results.append(r); continue
        c, left, right = p.evaluate(SAMPLE, [r['points'], W, H])
        side = [x for x in (left, right) if x is not None]
        r.update(centre=c, beside=side, ratio=round(c / statistics.mean(side), 2) if c and side and statistics.mean(side) > 0 else None)
        results.append(r)
    b.close()

by = {}
for r in results:
    if r.get('ratio'):
        by.setdefault(r['gallery'], []).append(r['ratio'])
summary = {g: dict(slots=len(v), median=round(statistics.median(v), 2), min=min(v), max=max(v),
                   in_3_to_5=sum(3 <= x <= 5 for x in v)) for g, v in sorted(by.items(), key=lambda kv: kv[0])}
out = dict(setting=label, time=when, method=__doc__.split('\n')[0], renderer='gpu' if gpu else 'swiftshader',
           size=[W, H], skipped=[r['id'] for r in results if 'skipped' in r or not r.get('ratio')],
           galleries=summary, slots=results, errors=errors)
json.dump(out, open(f'reports/gallery-contrast-{label}.json', 'w'), indent=1)
print(json.dumps(summary, indent=1), 'skipped', len(out['skipped']), errors)
