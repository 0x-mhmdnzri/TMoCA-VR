"""Private, local test session. No image is uploaded to a server."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json
out=Path('reports/BEFORE_AFTER_COMPARISONS/offices')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=840,height=540))
 p.set_default_timeout(120000)
 errors=[]
 p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' or 'another layout' in m.text else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 def load():
  p.goto('http://127.0.0.1:5186/?curator',wait_until='commit')
  p.wait_for_function('window.stats&&document.querySelector("#meter").hidden&&window.shelf&&window.works')
  assert not errors,errors[:2]
  p.evaluate("""async()=>{
    const mod=n=>import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/'+n+'.ts')).name)
    window.rr=await mod('render')
    document.body.classList.add('play')
    Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,5,21,8,30),weather:'clear'})
    environment.wake()
    // A work in the atrium, seen square from 2.3 m.
    const s=shelf.all().find(s=>s.galleryId==='1'),g=shelf.shown.get(s.id).group,n=new g.position.constructor(0,0,1).applyQuaternion(g.quaternion)
    window.testSlot=s.id
    stops.display=[g.position.x+2.3*n.x,g.position.y-1.62,g.position.z+2.3*n.z,Math.atan2(n.x,n.z)]
    stops.steps=[-11.65,-4,3.38,Math.PI]
  }""")
  assert p.evaluate("light.id")==json.load(open('src/light.json'))['bakedFor']
  assert p.evaluate("shelf.all().length===new Set(shelf.all().map(s=>s.id)).size")
  print('art',p.evaluate('shelf.all().length'),flush=True)
 def shot(k):
  data=p.evaluate("""async k=>{
   go(k)
   for(let j=0;j<3;j++)await new Promise(requestAnimationFrame)
   if(k==='steps')camera.rotation.x=-.58
   rr.renderer.toneMappingExposure=tune.adapted(k,false)
   rr.cull(false,false);rr.sharpen(true);rr.renderer.render(scene,camera)
   return rr.renderer.domElement.toDataURL('image/jpeg',.95)
  }""",k)
  (out/(k+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
  print(k,flush=True)
 load()
 for k in ['steps','admin1','office8','office17','office22','office10','1','display']:shot(k)
 p.mouse.click(420,270)
 p.wait_for_selector('#artPanel:not([hidden])',timeout=22000)
 p.click('#artPanel button[data-act=edit]')
 p.wait_for_selector('#curator:not([hidden])')
 p.fill('#curator input[name="title.fa"]','آزمون قاب')
 p.fill('#curator textarea[name="description.fa"]','شرح اول\nشرح دوم')
 p.set_input_files('#curator input[name=file]','public/tile.jpg')
 p.wait_for_function("document.querySelector('#curator').textContent.includes('ready')")
 p.click('#curator button[data-act=save]')
 p.wait_for_function("document.querySelector('#curator').textContent.includes('Saved')")
 with p.expect_download() as downloaded:p.click('#curator button[data-act=export]')
 record=json.loads(downloaded.value.path().read_text(encoding='utf8'))
 slot=p.evaluate('testSlot')
 assert record['slots'][slot]['artworkId'].startswith('art-'),record   # first file of the export: slots.json
 load()
 assert p.evaluate("registry.artwork(shelf.slot(testSlot).artworkId).title.fa")=='آزمون قاب'
 shot('display')
 # The plaque opens the same panel.
 x,y=p.evaluate("""()=>{const s=shelf.shown.get(testSlot),v=s.plaqueHit.getWorldPosition(new camera.position.constructor()).project(camera);return [(1+v.x)*420,(1-v.y)*270]}""")
 p.mouse.click(x,y)
 p.wait_for_selector('#artPanel:not([hidden])',timeout=22000)
 assert 'آزمون قاب' in p.inner_text('#artPanel')
 assert 'شرح دوم' in p.inner_text('#artPanel')
 p.screenshot(path=str(out/'plaque.png'))
 assert not errors,errors[:3]
 print('PASS')
 b.close()
