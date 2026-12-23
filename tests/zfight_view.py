"""Is the coplanar overlap found by pipelines/zfight.py visible? For each reported cell, stand 3 m away, render,
shift the camera by 1 mm and render again. Depth-fighting surfaces swap material under such a tiny move, so the
share of pixels whose colour changes by more than 8 levels is reported, next to a control of two renders at the same pose. Ordinary geometry changes almost nothing.
Run against a served build: python tests/zfight_view.py [--url=http://127.0.0.1:5191] [--n=5]"""
from playwright.sync_api import sync_playwright
from PIL import Image
import base64, io, json, sys
import numpy as np

url = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--url=')), 'http://127.0.0.1:5186')
n = int(next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--n=')), 5))
cells = json.load(open('reports/BLENDER_SKILL_RUNS/zfight.json'))['top'][:n]
SHOT = """async ([x,y,z,a,t,dx]) => { pose(x+dx,y,z,a,t); for (let i=0;i<3;i++) await new Promise(r=>requestAnimationFrame(r));
 return document.querySelector('canvas').toDataURL('image/png') }"""
out = []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    p = b.new_page(viewport=dict(width=480, height=320)); p.set_default_timeout(600000)
    p.add_init_script("const o=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(x){return x===37446?'Test GPU':o.call(this,x)}")
    p.route('**/*open-meteo*/**', lambda r: r.abort())
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
    p.evaluate("()=>{Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,11,20,8,40),weather:'clear',lights:'on'});environment.wake()}")
    for c in cells:
        x, y, z = c['three']
        # Look along the dominant facing direction of the overlapping faces, from 3 m in front of them.
        face = max(c['facing'], key=c['facing'].get)
        d = {'x+': (3, 0, 0), 'x-': (-3, 0, 0), 'z+': (0, 0, 3), 'z-': (0, 0, -3), 'y+': (2, 2.5, 2), 'y-': (2, -3, 2)}[face]
        ex, ez = x + d[0], z + d[2]
        g = p.evaluate("([x,z,y])=>floor(x,z,y)", [ex, ez, y - 1 if face != 'y-' else y - 4])
        if not g:
            out.append(dict(cell=c['three'], face=face, skipped='no floor at the viewpoint')); continue
        ey = g['y'] + 1.65
        import math
        a = math.atan2(-(x - ex), -(z - ez)); t = math.atan2(y - ey, math.hypot(x - ex, z - ez))
        imgs = [np.asarray(Image.open(io.BytesIO(base64.b64decode(p.evaluate(SHOT, [ex, g['y'], ez, a, t, dx]).split(',')[1]))).convert('RGB'), 'f4') for dx in (0, 0, .001)]
        control = float((np.abs(imgs[1] - imgs[0]).max(2) > 8).mean())  # same pose twice: dither and animated noise
        changed = float((np.abs(imgs[2] - imgs[1]).max(2) > 8).mean())
        imgs = [imgs[1], imgs[2]]
        Image.fromarray(np.uint8(np.abs(imgs[1] - imgs[0]).clip(0, 255) * 4 % 256)).save(f"reports/BLENDER_SKILL_RUNS/zfight-{len(out)}.png")
        out.append(dict(cell=c['three'], face=face, eye=[ex, g['y'], ez], changed_share=round(changed, 4), control_share=round(control, 4), kinds=c['kinds']))
    b.close()
json.dump(out, open('reports/BLENDER_SKILL_RUNS/zfight-view.json', 'w'), indent=1)
print(json.dumps(out, indent=1))
