"""Diagnostic diffuse clay path traces of the same static building. Vite on 5186."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import numpy as np, base64, mitsuba as mi
from PIL import Image
mi.set_variant('scalar_rgb')
out=Path('reports/OFFLINE_REFERENCE_RENDERS')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page()
 p.goto('http://127.0.0.1:5186')
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=90000)
 meshes,sun,stops=p.evaluate("""async ()=>{
 const zones=scene.children.filter(g=>g.isGroup && g!==rig)
 const {direction}=await import('/src/daylight.ts')
 const buckets=[[],[],[]]
 for(const z of zones)for(const m of z.children){
 const a=m.material
 if(a.transparent||a.alphaTest||a.metalness===.85)continue
 const dst=buckets[a.isMeshBasicMaterial?1:a.color.r<.15?2:0]
 const data=(m.geometry.index?m.geometry.toNonIndexed():m.geometry).attributes.position.array
 for(let i=0;i<data.length;i++)dst.push(data[i])
 }
 return [buckets.map(v=>{
 const bytes=new Uint8Array(new Float32Array(v).buffer)
 let s='';for(let i=0;i<bytes.length;i+=16000)s+=String.fromCharCode(...bytes.subarray(i,i+16000))
 return btoa(s)
 }),direction.toArray(),stops]
 }""")
 b.close()
assert len(meshes[0])>100000
scene={'type':'scene','integrator':{'type':'path','max_depth':5},'sky':{'type':'constant','radiance':.65},'sun':{'type':'directional','direction':[-v for v in sun],'irradiance':2.1}}
for i,m in enumerate(meshes):
 a=np.frombuffer(base64.b64decode(m),dtype='float32')
 props=mi.Properties()
 props['bsdf']=mi.load_dict({'type':'twosided','material':{'type':'diffuse','reflectance':[.5,.75,.09][i]}})
 if i==1:props['emitter']=mi.load_dict({'type':'area','radiance':3.5})
 mesh=mi.Mesh('mesh'+str(i),len(a)//3,len(a)//9,props)
 params=mi.traverse(mesh)
 params['vertex_positions']=a.copy()
 params['faces']=np.arange(len(a)//3,dtype=np.uint32)
 params.update()
 scene['mesh'+str(i)]=mesh
world=mi.load_dict(scene)
for key in ['entry','1','5','2','court','garden','pool','7','terrace','air']:
 x,y,z,yaw=stops.get(key,[38,27,41,.82])
 pitch={'air':-.5,'entry':.05,'1':.02}.get(key,0)
 pos=np.array([x,y+1.62,z])
 target=pos+[-np.sin(yaw),np.tan(pitch),-np.cos(yaw)]
 sensor=mi.load_dict({'type':'perspective','fov':68,'fov_axis':'y','to_world':mi.ScalarTransform4f.look_at(origin=pos,target=target,up=[0,1,0]),'film':{'type':'hdrfilm','width':320,'height':200}})
 img=np.array(mi.render(world,sensor=sensor,spp=12))
 Image.fromarray((255*(img/(1+img))**(1/2.2)).astype('uint8')).save(out/(key+'.png'))
