"""Exercise desktop-only shader paths on Chrome with local assets."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

out = Path('reports/BEFORE_AFTER_COMPARISONS/realism-desktop')
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    p = browser.new_page(viewport=dict(width=800, height=450))
    p.set_default_timeout(240000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:2000]) if m.type == 'error' else None)
    base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5186'
    p.goto(base+'/?inspect', wait_until='domcontentloaded')
    p.wait_for_function("window.stats && document.querySelector('#meter').hidden")
    p.add_style_tag(content='body > :not(canvas){visibility:hidden!important}')
    for stop, profile, weather in [('garden',1,'TEHRAN_CRYSTAL_CLEAR_ULTRA'),('court',1,'rain'),
                                   ('pool',1,'clear'),('7',1,'clear'),('entry',4,'clear'),('1',5,'clear')]:
        p.evaluate("""async ([stop,index,weather])=>{
          const q=document.querySelector('#quality'),lens=document.querySelector('#cinematic')
          if(q.selectedIndex!==index){q.selectedIndex=index;q.dispatchEvent(new Event('change'))}
          lens.checked=stop==='pool';lens.dispatchEvent(new Event('change'))
          Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,5,21,8,30),weather})
          environment.wake();go(stop)
          for(let i=0;i<10;i++)await new Promise(requestAnimationFrame)
        }""", [stop,profile,weather])
        assert not errors,errors
        assert p.evaluate("scene.getObjectByName('Alborz DEM')?.visible")
        if stop in ('garden','court'):
            assert p.evaluate("scene.getObjectByName('Park birds')?.visible") == (stop=='garden')
        if stop=='entry':
            assert p.evaluate("!!scene.getObjectByName('glass')?.material.envMap")
        p.screenshot(path=out/(stop+'.png'))
        print(stop,profile,weather,flush=True)
    browser.close()
