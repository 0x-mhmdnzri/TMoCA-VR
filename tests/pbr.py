"""Compile hardware shaders on SwiftShader. This does not measure GPU performance."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64
out=Path('reports/BEFORE_AFTER_COMPARISONS/pbr')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=640,height=400))
 errors=[]
 p.on('console',lambda m:errors.append(m.text[:1400]) if m.type=='error' else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/src/device.ts*',lambda r:r.fulfill(content_type='application/javascript',body='export const software=false'))
 p.goto('http://127.0.0.1:5186',wait_until='commit',timeout=120000)
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=120000)
 p.evaluate('Object.assign(stops,{well:[-46.14,-1.8,50.5,0],west:[37,0,4,Math.PI*1.25]})')
 for k in ['well','entry','1','west','air','2']:
  data=p.evaluate("""async k=>{
   const r=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/render.ts')).name)
   go(k)
   for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
   if(k==='well')camera.rotation.x=.19
   r.sharpen(true)
   r.renderer.render(scene,camera)
   return r.renderer.domElement.toDataURL('image/jpeg',.95)
  }""",k)
  assert not errors,errors[:3]
  (out/(k+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
 b.close()
