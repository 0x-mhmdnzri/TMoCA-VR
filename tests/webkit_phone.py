"""The visit in WebKit, the engine of iPhone Safari, emulating an iPhone.

Playwright's WebKit build is not iOS: it has no jetsam memory limit and its own WebGL backend, so this does not reproduce a
memory crash. It does catch what WebKit itself rejects (APIs, CSS, shader or WebGL differences) and checks the crash guard:
a load left marked open makes the next load in the tab take the lighter path (src/device.ts).

Usage: python -X utf8 tests/webkit_phone.py [base-url]
"""
from playwright.sync_api import sync_playwright
import json, os, sys

base = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('TMOCA_URL', 'http://127.0.0.1:5186')
result = {}
with sync_playwright() as pw:
    b = pw.webkit.launch()
    ctx = b.new_context(**pw.devices['iPhone 13'])
    p = ctx.new_page(); errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.set_default_timeout(int(os.environ.get('TMOCA_TIMEOUT', '900000')))
    p.goto(base, wait_until='domcontentloaded')
    result['webgl2'] = p.evaluate("!!document.createElement('canvas').getContext('webgl2')")
    p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&stats.frames.length>2")
    result['first'] = p.evaluate("({lite:document.body.classList.contains('lite'),phone:document.body.classList.contains('phone'),ratio:renderer.getPixelRatio(),enter:document.querySelector('#enter').disabled,full:!document.querySelector('#full').hidden})")
    p.locator('#enter').tap(); p.wait_for_function("document.body.classList.contains('play')")
    result['gesture_hint'] = p.evaluate("!document.querySelector('#gesture').hidden")
    p.screenshot(path='reports/phone/webkit-walk.png')
    # Crash guard: a crash ends the page without pagehide or visibilitychange clearing the open mark; the old page is kept from clearing it.
    crash = "(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='tmoca-open'&&v==='0')return;return set.call(this,k,v)}})()"
    for step in (1, 2, 3):
        p.evaluate(crash); p.reload(wait_until='domcontentloaded')
        if step < 3:
            p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&stats.frames.length>2")
            result[f'after_crash_{step}'] = p.evaluate("({lite:document.body.classList.contains('lite'),notice:!!document.querySelector('#lighter'),terrain:!!scene.getObjectByName('Alborz DEM'),failures:sessionStorage.getItem('tmoca-failures')})")
        else:
            p.wait_for_selector('#stopped')
            result['after_crash_3'] = p.evaluate("({stopped:!!document.querySelector('#stopped'),canvas:!!document.querySelector('canvas')})")
            p.screenshot(path='reports/phone/webkit-stopped.png')
            p.locator('#stopped button').tap(); p.wait_for_function("window.stats&&stats.frames.length>2")
            result['after_retry'] = p.evaluate("({lite:document.body.classList.contains('lite'),failures:sessionStorage.getItem('tmoca-failures')})")
    result['errors'] = errors[:12]
    ctx.close(); b.close()
print(json.dumps(result, indent=1, ensure_ascii=False))
