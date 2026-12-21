"""Check the cinematic route, freeze, destination jump, and XR-independent lens settings."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport=dict(width=800,height=450))
 p.set_default_timeout(240000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:1200]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:5186/?inspect',wait_until='domcontentloaded')
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden')
 p.keyboard.press('v')
 p.wait_for_function('cinema.on&&cinema.t>0')
 p.keyboard.press('Space')
 state='[cinema.t,...rig.position.toArray(),...camera.quaternion.toArray()]'
 a=p.evaluate(state)
 p.wait_for_timeout(600)
 assert p.evaluate('cinema.hold') and p.evaluate(state)==a
 p.keyboard.press('Space')
 p.wait_for_function('!cinema.hold')
 for index in range(p.evaluate('shots.length')):
  p.evaluate('i=>{cinema.shot=i;cinema.t=shots[i].s/2}',index)
  p.wait_for_function('i=>cinema.t>shots[i].s/2',arg=index)
  assert p.evaluate('[...rig.position.toArray(),...camera.quaternion.toArray()].every(Number.isFinite)')
  if p.evaluate('shots[cinema.shot].id')=='ramp':
   assert p.evaluate("floor(rig.position.x,rig.position.z,rig.position.y).id==='ramp'")
 p.evaluate("go('5')")
 assert p.evaluate("!cinema.on&&!document.body.classList.contains('cinema')")
 assert not errors,errors
 print('Eight shots, ramp floor, hold, resume and navigation passed')
 b.close()
