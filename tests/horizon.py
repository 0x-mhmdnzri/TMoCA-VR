"""Inspect skyline after adjusting the haze. Also recheck external cameras."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64
with sync_playwright() as pw:
 for mode in ['after','pbr']:
  b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  p=b.new_page(viewport=dict(width=800,height=500) if mode=='after' else dict(width=640,height=400))
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
  if mode=='pbr':
   p.route('**/src/device.ts*',lambda r:r.fulfill(content_type='application/javascript',body='export const software=false'))
  p.goto('http://127.0.0.1:5186',wait_until='commit')
  p.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=120000)
  p.evaluate('Object.assign(stops,{west:[37,0,4,Math.PI*1.25]})')
  for k in ['alborz','air','west','entry']:
   data=p.evaluate("""async k=>{
    const r=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/render.ts')).name)
    go(k==='alborz'?'air':k)
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
    if(k==='alborz'){
     rig.position.set(17,19,17)
     camera.rotation.set(.05,Math.PI*.75,0)
     r.cull(true)
    }
    r.sharpen(true)
    r.renderer.render(scene,camera)
    return r.renderer.domElement.toDataURL('image/jpeg',.96)
   }""",k)
   assert not errors,errors[:3]
   (Path('reports/BEFORE_AFTER_COMPARISONS')/mode/(k+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
  b.close()
