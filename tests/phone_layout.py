"""Phone and tablet layout: every overlay in reach, inside the screen and not on top of another, at common sizes.

Emulates touch devices (mobile user agent, coarse pointer) at portrait and landscape sizes from 320x568 to 1024x768, in four
states: the intro, walking, the menu open and the plan open; walking and the menu again in English. Checks, per state:
  - no control or panel leaves the visual viewport, and the page does not scroll sideways;
  - header buttons, the plan, the menu, the touch stick, the map button and the footer text do not overlap one another;
  - a one-finger drag on the canvas turns the view;
  - every visible button and select is at least 40 CSS px in its smaller dimension (tap target; WCAG 2.5.8 asks for 24).
Screenshots go to reports/phone/<w>x<h>-<state>.png. Runs on the software path; the layout does not depend on the renderer.

Usage: python -X utf8 tests/phone_layout.py [base-url] [sizes, e.g. 320x568,844x390]
"""
from playwright.sync_api import sync_playwright
import json, os, sys

base = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('TMOCA_URL', 'http://127.0.0.1:5186')
SIZES = [(320, 568), (360, 640), (375, 667), (390, 844), (430, 932), (568, 320), (844, 390), (768, 1024), (1024, 768)]
if len(sys.argv) > 2:
    SIZES = [tuple(int(v) for v in s.split('x')) for s in sys.argv[2].split(',')]
UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
      'Version/18.0 Mobile/15E148 Safari/604.1')
os.makedirs('reports/phone', exist_ok=True)

CHECK = r'''(state)=>{
 const vw=innerWidth,vh=innerHeight,problems=[]
 const shown=e=>{if(!e)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0}
 const box=e=>e.getBoundingClientRect()
 const name=e=>e.id?'#'+e.id:e.className?'.'+String(e.className).split(' ')[0]:e.tagName
 const parts=[...document.querySelectorAll('header button,header select,#aerialToggle,#stick,#menu,#plan,#loc,#about,#intro,#artPanel,#lighter')].filter(shown)
 for(const e of parts){const r=box(e);if(r.left<-.5||r.top<-.5||r.right>vw+.5||r.bottom>vh+.5)problems.push(`${name(e)} outside the screen: ${[r.left,r.top,r.right,r.bottom].map(Math.round)}`)}
 if(document.documentElement.scrollWidth>vw+.5)problems.push('page scrolls sideways')
 // Overlap: pairs of independent overlays. Header buttons are checked among themselves.
 const solo=parts.filter(e=>!e.closest('header')||e.tagName!=='STRONG')
 const over=(a,b)=>{const r=box(a),s=box(b);const x=Math.min(r.right,s.right)-Math.max(r.left,s.left),y=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);return x>1&&y>1}
 const container=(a,b)=>a.contains(b)||b.contains(a)
 for(let i=0;i<solo.length;i++)for(let j=i+1;j<solo.length;j++){const a=solo[i],b=solo[j];if(container(a,b))continue
  if((a.id==='loc'||a.id==='about')&&(b.id==='loc'||b.id==='about'))continue
  if(over(a,b))problems.push(`${name(a)} overlaps ${name(b)}`)}
 for(const e of [...document.querySelectorAll('button,select')].filter(shown)){
  if(e.closest('#curator,.aerial-map'))continue
  const r=box(e);if(Math.min(r.width,r.height)<40)problems.push(`${name(e)} tap target ${Math.round(r.width)}x${Math.round(r.height)}`)}
 return problems
}'''

report = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    for w, h in SIZES:
        ctx = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA)
        p = ctx.new_page(); errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(int(os.environ.get('TMOCA_TIMEOUT', '600000')))
        p.goto(base, wait_until='domcontentloaded')
        p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&stats.frames.length>2")
        key = f'{w}x{h}'; report[key] = {}
        def shot(state):
            p.wait_for_timeout(300)
            report[key][state] = p.evaluate(CHECK, state)
            p.screenshot(path=f'reports/phone/{key}-{state}.png')
        shot('intro')
        p.locator('#enter').tap(); p.wait_for_function("document.body.classList.contains('play')")
        shot('walk')
        # One-finger drag on the canvas turns the view (touch pointers measure their own step, src/main.ts).
        cdp = ctx.new_cdp_session(p); x0, y0 = w * .6, h * .45; turn0 = p.evaluate('camera.rotation.y')
        cdp.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[dict(x=x0, y=y0)]))
        for k in range(1, 9):
            cdp.send('Input.dispatchTouchEvent', dict(type='touchMove', touchPoints=[dict(x=x0 - k * 12, y=y0)]))
        cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
        p.wait_for_timeout(400); turned = p.evaluate('camera.rotation.y') - turn0
        if abs(turned) < .1: report[key]['touch-look'] = [f'a 96 px drag turned the view by {turned:.3f} rad']
        p.locator('#settings').tap(); p.wait_for_function("!document.querySelector('#menu').hidden")
        shot('menu')
        p.locator('#settings').tap()
        p.locator('#planToggle').tap(); p.wait_for_function("!document.querySelector('#plan').hidden")
        shot('plan')
        p.locator('#planToggle').tap()
        # English: other label widths, left-to-right
        p.locator('#lang').tap(); p.wait_for_function("document.documentElement.dir==='ltr'")
        shot('walk-en')
        p.locator('#settings').tap(); p.wait_for_function("!document.querySelector('#menu').hidden")
        shot('menu-en')
        p.locator('#settings').tap()
        report[key]['errors'] = errors
        ctx.close()
    b.close()
bad = {k: {s: v for s, v in r.items() if v} for k, r in report.items()}
bad = {k: v for k, v in bad.items() if v}
json.dump(report, open('reports/phone/layout.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps(bad, indent=1, ensure_ascii=False) if bad else 'layout ok')
sys.exit(1 if bad else 0)
