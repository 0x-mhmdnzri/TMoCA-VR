"""Check the real meshes in the lower junction independently of walk colliders."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json
out=Path('reports/BEFORE_AFTER_COMPARISONS/lower')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=500))
 p.set_default_timeout(120000)
 errors=[]
 p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:5186',wait_until='commit')
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden')
 a=p.evaluate("""async()=>{
  const mod=n=>import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/'+n+'.ts')).name)
  window.rr=await mod('render')
  const {zones}=await mod('build')
  const T=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/three.js?')).name)
  const ray=new T.Raycaster(),errors=[]
  // The closed leaf only stands in the annex doorway while the annex is switched off (render.ts); the annex is on here.
  const meshes=zones.filter(z=>!z.userData.closed).flatMap(z=>z.children)
  scene.updateMatrixWorld(true)
  function check(path){
   for(let j=1;j<path.length;j++){
    const a=new T.Vector3(...path[j-1]),b=new T.Vector3(...path[j])
    const dir=b.clone().sub(a).normalize()
    for(const h of [.46,1.62]){
     ray.set(a.clone().setY(a.y+h),dir)
     ray.far=a.distanceTo(b)
     const hit=ray.intersectObjects(meshes,false)[0]
     if(hit)errors.push([hit.object.name,hit.point.toArray()])
    }
   }
  }
  check([[-7.4,-3.78,2.4],[-7.4,-4,-1.45],[-11.65,-4,-1.45],[-11.65,-4,-13.85],[-11.65,0,-20.69],[-11.65,0,-21.45],[-9.35,0,-21.45],[-9.35,0,-14.5],[0,0,-14.5]])
  check([[-7.4,-4,.04],[-22,-4,.04]])
  check([[-15.3,-4,-3],[-15.3,-4,-6.5]])
  return {id:light.id,errors}
 }""")
 print(a,flush=True)
 assert a['id']==json.load(open('src/light.json'))['bakedFor']
 p.evaluate("""()=>{Object.assign(environment.settings,{mode:'manual',ms:Date.UTC(2026,5,21,8,30),weather:'clear'});environment.wake()}""")
 p.wait_for_function('environment.state.sun.el>60')
 for k,x,y,z,yaw,pitch in [('arrival',-7.37,-3.76,2.53,.61,0),('junction',-6.64,-4,0,1.57,0),('basin',-9.78,-4,0,-1.57,0),('offices',-11.65,-4,-1.2,3.14,-.12),('cinema',-11.65,-4,1.62,0,0),('stairs',-11.65,-4,-11.5,0,.24)]:
  data=p.evaluate("""async ([x,y,z,yaw,pitch])=>{
   go('return')
   for(let j=0;j<2;j++)await new Promise(requestAnimationFrame)
   rig.position.set(x,y,z);camera.position.set(0,1.62,0);camera.rotation.set(pitch,yaw,0)
   rr.renderer.toneMappingExposure=tune.adapted('return',false)
   rr.cull(false,false);rr.sharpen(true);rr.renderer.render(scene,camera)
   return rr.renderer.domElement.toDataURL('image/jpeg',.95)
  }""",[x,y,z,yaw,pitch])
  (out/(k+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
 assert not errors,errors[:2]
 assert not a['errors'],a
 print('PASS')
 b.close()
