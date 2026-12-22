"""Same park views across seasons, with optional software rendering."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path('reports/BEFORE_AFTER_COMPARISONS') / sys.argv[1]
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    software = '--software' in sys.argv
    b = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'] if software else [])
    p = b.new_page(viewport=dict(width=960 if software else 1440,height=540 if software else 810))
    p.set_default_timeout(200000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text[:1400]) if m.type=='error' else None)
    p.goto('http://127.0.0.1:5186/?inspect',wait_until='domcontentloaded')
    p.wait_for_function('window.stats && document.querySelector("#meter").hidden && window.planted')
    p.add_style_tag(content='body > :not(canvas){visibility:hidden!important}')
    print(p.evaluate("""()=>{let counts={};for(const t of planted())counts[t.kind]=(counts[t.kind]||0)+1;return counts}"""),flush=True)
    counts=p.evaluate('''()=>{const trees=planted().filter(t=>t.park)
      return [trees.length,trees.filter(t=>Math.hypot(t.x,t.z)<295).length,
              trees.filter(t=>t.scale<.52).length,trees.filter(t=>Number.isFinite(t.y)).length]}''')
    print('park, within 295 m, understory, rooted',counts,flush=True)
    assert counts[0]==14251*12 and counts[1]>55000 and counts[2]>90000 and counts[3]>=counts[1]
    capacity=p.evaluate("""()=>scene.getObjectByName('Planting').children
      .filter(m=>m.name==='Laleh grove').reduce((sum,m)=>sum+m.instanceMatrix.count,0)""")
    assert capacity>50000,capacity
    print('batched grove instances',capacity,flush=True)
    for name,month,point in [('museum',5,None),('park',5,[12,35,-40,.57,-.3]),('edge',5,[32,0,-14,0,.05]),('winter',11,None)]:
        p.evaluate("""async ([month,point])=>{
          Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,month,21,9),weather:'TEHRAN_CRYSTAL_CLEAR_ULTRA'})
          environment.wake();go('air');if(point)pose(...point)
          for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
        }""",[month,point])
        p.screenshot(path=out/(name+'.png'))
        assert p.evaluate("scene.getObjectByName('Planting').visible")
        assert not errors,errors
        print(name,flush=True)
    b.close()
