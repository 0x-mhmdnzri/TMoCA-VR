from playwright.sync_api import sync_playwright
from pathlib import Path

import sys,json,base64
root=Path('reports/BEFORE_AFTER_COMPARISONS')
out=root/sys.argv[1]
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=500))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:5186',wait_until='commit',timeout=120000)
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=120000)
 if sys.argv[1]=='after':
  Path('reports/collision.json').write_text(json.dumps(p.evaluate('({wallLines,obstacles,stops})')))
 results={}
 assert p.evaluate("window.scene.getObjectByName('Mapped context')?.children.length===5")
 p.evaluate("Object.assign(stops,{well:[-46.14,-1.8,50.5,0],west:[37,0,4,Math.PI*1.25],close:[19.9,0,17.4,.785]})")
 for k in ['entry','1','5','court','garden','air','pool','terrace',*'2346789','well','west','close']:
  data,results[k]=p.evaluate("""async k=>{
   const r=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/render.ts')).name)
   if(r.camera!==camera)throw Error('wrong renderer')
   go(k)
   for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)
   if(k==='well')camera.rotation.x=.19
   r.sharpen(true)
   const start=performance.now()
   for(let i=0;i<3;i++){r.renderer.render(scene,camera);r.renderer.getContext().finish()}
   return [r.renderer.domElement.toDataURL('image/jpeg',.94),{ms:(performance.now()-start)/3,calls:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles,ratio:r.renderer.getPixelRatio()}]
  }""",k)
  (out/(k+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
 (out/'stats.json').write_text(json.dumps(results,indent=2))
 if sys.argv[1]=='after':
  p.evaluate("go('entry')")
  p.keyboard.down('w')
  p.evaluate("async()=>{for(let i=0;i<18;i++)await new Promise(requestAnimationFrame)}")
  p.keyboard.up('w')
  end=p.evaluate('rig.position.toArray()')
  assert end[0]<27.5 and end[2]<30,end
  print('walk',end)
  p.evaluate("""()=>{stops.entry=[21,0,21,Math.PI/4];go('entry')
   document.querySelector('#speed').value='2.5'}""")
  p.keyboard.down('w')
  trace=p.evaluate("""async()=>{
    const result=[]
    for(let i=0;i<120;i++){
     await new Promise(requestAnimationFrame)
     result.push([...rig.position.toArray(),exposureNow()])
     if(rig.position.x<10.5)break
    }
    return result
  }""")
  p.keyboard.up('w')
  (out/'walk.json').write_text(json.dumps(trace))
  assert trace[-1][0]<10.5,trace[-1]
  assert all(abs(q[0]-q[2])<.1 for q in trace)
  print('portal',len(trace),trace[-1])
 b.close()
 assert not errors,errors[:3]
