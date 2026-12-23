"""Inspect skyline after adjusting the haze. Also recheck external cameras."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,sys
import numpy as np
for spacing in (30,120):
 heights=np.fromfile(f'public/tehran-{spacing}.bin','<u2').reshape(2049,2049)/4-128
 assert heights[1024,1024]==1242 and heights.max()<5700
 if spacing==120:assert -40<heights.min()<-10 and np.max(np.abs(np.diff(heights)))<300
 else:assert 3900<heights.max()<4000

with sync_playwright() as pw:
 for mode in sys.argv[1:] or ['depth']:
  (Path('reports/BEFORE_AFTER_COMPARISONS')/mode).mkdir(parents=True,exist_ok=True)
  b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  p=b.new_page(viewport=dict(width=800,height=500) )
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
  if mode=='pbr':
   p.route('**/src/device.ts*',lambda r:r.fulfill(content_type='application/javascript',body='export const software=false'))
  p.goto(__import__('os').environ.get('TMOCA_URL','http://127.0.0.1:5186')+'/?inspect',wait_until='commit')
  p.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=120000)
  p.evaluate('Object.assign(stops,{west:[37,0,4,Math.PI*1.25]})')
  for k in ['alborz','air','west','entry','1','pool','5','9','court','garden']:
   data=p.evaluate("""async k=>{
    const r=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/render.ts')).name)
    Object.assign(environment.settings,{mode:'manual',ms:Date.parse('2026-12-21T09:00Z'),weather:'TEHRAN_CRYSTAL_CLEAR_ULTRA'});environment.wake();go(k==='alborz'?'air':k)
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
    if(k==='alborz'){
     rig.position.set(17,19,17)
     camera.rotation.set(.05,Math.PI*.75,0)
     const trees=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/trees.ts')).name)
     trees.tend(rig.position)
     r.cull(true)
    }
    r.sharpen(true)
    r.renderer.render(scene,camera)
    return r.renderer.domElement.toDataURL('image/jpeg',.96)
   }""",k)
   assert not errors,errors[:3]
   (Path('reports/BEFORE_AFTER_COMPARISONS')/mode/(k+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
  b.close()
