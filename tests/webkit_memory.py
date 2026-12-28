"""Memory of the WebKit processes while the visit loads and runs, emulating an iPhone.

iOS Safari runs pages in WebKit's web process and draws WebGL in its GPU process, and stops a tab whose process takes more memory
than the device allows; the tab then loads again. This runs Playwright's WebKit (not iOS, no such limit) with iPhone 13 emulation
and samples the private memory of both processes every few seconds, beside the page's own state, so that the paths can be compared.
Windows only (process memory is read with Get-Process). Run nothing else in WebKit at the same time.

Usage: python -X utf8 tests/webkit_memory.py [base-url] [query, e.g. ?full] [--minutes 6] [--out reports/perf/webkit-<name>.json]
"""
from playwright.sync_api import sync_playwright
import json, os, subprocess, sys, time

args = [a for a in sys.argv[1:] if not a.startswith('--')]
base = args[0] if args else os.environ.get('TMOCA_URL', 'http://127.0.0.1:5186')
query = args[1] if len(args) > 1 else ''
minutes = float(sys.argv[sys.argv.index('--minutes') + 1]) if '--minutes' in sys.argv else 6
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
STATE = '''()=>({loading:!document.querySelector('#meter').hidden,frames:window.stats?.frames?.length??0,lite:document.body.classList.contains('lite'),
 textures:window.renderer?.info.memory.textures,geometries:window.renderer?.info.memory.geometries,programs:window.renderer?.info.programs?.length,
 calls:window.renderer?.info.render.calls,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):null})'''


def processes():
    ps = "Get-Process | ? { $_.ProcessName -match '^WebKit(Web|GPU)Process$' } | % { $_.ProcessName+' '+[int]($_.PrivateMemorySize64/1MB) }"
    rows = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True).stdout.split('\n')
    mb = {'web': 0, 'gpu': 0}
    for r in rows:
        if r.strip():
            n, v = r.split(); mb['gpu' if 'GPU' in n else 'web'] += int(v)
    return mb


samples = []; errors = []
with sync_playwright() as pw:
    b = pw.webkit.launch()
    ctx = b.new_context(**pw.devices['iPhone 13'])
    p = ctx.new_page()
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    start = time.time(); p.goto(base + '/' + query, wait_until='domcontentloaded')
    started = False
    while time.time() - start < minutes * 60:
        try:
            s = p.evaluate(STATE)
        except Exception as e:
            s = {'error': str(e)[:120]}
        s.update(processes()); s['t'] = round(time.time() - start); samples.append(s)
        print(json.dumps(s), flush=True)
        if not started and s.get('frames', 0) > 2 and not s.get('loading', True):
            p.evaluate("document.querySelector('#enter').click()"); started = True
        time.sleep(8)
    ctx.close(); b.close()
peak = {k: max(x.get(k, 0) for x in samples) for k in ('web', 'gpu')}
result = {'query': query, 'minutes': minutes, 'peak_mb': peak, 'last': samples[-1], 'errors': errors[:12], 'samples': samples}
print(json.dumps({k: result[k] for k in ('query', 'peak_mb', 'last', 'errors')}, indent=1))
if out:
    json.dump(result, open(out, 'w'), indent=1)
