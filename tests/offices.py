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
  p.goto('http://127.0.0.1:5186',wait_until='commit')
  p.wait_for_function('window.stats&&document.querySelector("#meter").hidden')
  assert not errors,errors[:2]
  p.evaluate("""async()=>{
    const mod=n=>import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/'+n+'.ts')).name)
    window.rr=await mod('render')
    window.works=(await mod('collection')).catalog
    document.body.classList.add('play')
    Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,5,21,8,30),weather:'clear'})
    environment.wake()
    const {center:c,normal:n}=works.find(s=>s.room==='1')
    stops.display=[c.x+2.3*n.x,c.y-1.62,c.z+2.3*n.z,Math.atan2(n.x,n.z)]
    stops.steps=[-11.65,-4,3.38,Math.PI]
  }""")
  assert p.evaluate("light.id")==json.load(open('src/light.json'))['bakedFor']
  assert p.evaluate("works.length===new Set(works.map(w=>w.id)).size")
  print('art',p.evaluate('works.length'),flush=True)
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
 p.wait_for_selector('#work[open]',timeout=22000)
 p.click('#work summary')
 p.fill('#workTitle','آزمون قاب')
 p.fill('#workDetails','شرح اول\nشرح دوم')
 p.set_input_files('#workFile','public/tile.jpg')
 p.click('#workSave')
 p.wait_for_function("document.querySelector('#workName').textContent==='آزمون قاب'")
 p.click('#work summary')
 with p.expect_download() as downloaded:p.click('#workExport')
 record=json.loads(downloaded.value.path().read_text())
 assert record['title']=='آزمون قاب' and record['image'].startswith('data:image/jpeg;base64,')
 p.click('#workClose')
 load()
 p.wait_for_function("works.some(w=>w.overlay)")
 shot('display')
 x,y=p.evaluate("""()=>{const v=works.find(s=>s.room==='1').tag.clone().project(camera);return [(1+v.x)*420,(1-v.y)*270]}""")
 p.mouse.click(x,y)
 p.wait_for_selector('#work[open]',timeout=22000)
 assert p.inner_text('#workName')=='آزمون قاب'
 assert 'شرح دوم' in p.inner_text('#workText')
 p.screenshot(path=str(out/'plaque.png'))
 p.click('#repro')
 assert p.evaluate("document.getElementById('repro').classList.contains('zoom')")
 assert not errors,errors[:3]
 print('PASS')
 b.close()
