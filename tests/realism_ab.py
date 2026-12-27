"""Before/after stills for realistic.md: Cinematic Ultra with the desktop shader paths forced (?gpu), so SwiftShader
renders what a GPU would. Writes to reports/BEFORE_AFTER_COMPARISONS/realism-12/<tag>/ (gitignored).

python tests/realism_ab.py <tag> [base-url] [view,view,...]      (default base http://127.0.0.1:5191, all views)"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, time

tag = sys.argv[1]
base = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:5191'
out = Path('reports/BEFORE_AFTER_COMPARISONS/realism-12') / tag
out.mkdir(parents=True, exist_ok=True)
# stop, UTC hour (Tehran is UTC+3:30), weather, pose (x, y, z, yaw, pitch) or None for the stop's own view
VIEWS = [('entry', 13.0, 'clear', None), ('pool', 9.0, 'clear', None), ('garden', 12.5, 'clear', None),
         ('1', 8.0, 'clear', None), ('court', 6.5, 'clear', None)]
if len(sys.argv) > 3:
    VIEWS = [v for v in VIEWS if v[0] in sys.argv[3].split(',')]
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    p = b.new_page(viewport=dict(width=960, height=540))
    p.set_default_timeout(900000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:1500]) if m.type == 'error' else None)
    p.goto(base + '/?gpu&inspect', wait_until='commit')
    p.wait_for_function("window.stats && document.querySelector('#meter').hidden")
    p.add_style_tag(content='body > :not(canvas){visibility:hidden!important}')
    for stop, hour, weather, pose in VIEWS:
        t0 = time.time()
        p.evaluate("""async ([stop,hour,weather,pose])=>{
          const q=document.querySelector('#quality');if(q.selectedIndex!==4){q.selectedIndex=4;q.dispatchEvent(new Event('change'))}
          Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,8,22,Math.floor(hour),(hour%1)*60),weather})
          environment.wake();go(stop);if(pose)window.pose(...pose)
          for(let i=0;i<8;i++)await new Promise(requestAnimationFrame)
        }""", [stop, hour, weather, pose])
        p.screenshot(path=out / f'{stop}.png')
        print(tag, stop, round(time.time() - t0), 's', flush=True)
    assert not errors, errors
    b.close()
