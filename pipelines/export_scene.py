"""Export the static Three model in nominal metres, before browser-only culling."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=480,height=300))
 p.goto('http://127.0.0.1:5186',wait_until='commit',timeout=120000)
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden',timeout=120000)
 data=p.evaluate("""async()=>{
 const source=async name=>import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/'+name+'.ts')).name)
 const {zones}=await source('build'),{cells}=await source('layout'),{direction}=await source('daylight')
 const meshes={}
 for(const z of zones)for(const m of z.children){
  if(m.material.transparent||m.material.alphaTest||m.name==='pane')continue
  const name=({sky:'aperture',glow:'bulb',white:'plaster'})[m.name]??m.name
  const dst=meshes[name]??=[]
  const a=m.geometry.attributes.position.array
  for(let i=0;i<a.length;i+=3)dst.push(+a[i].toFixed(4),-a[i+2].toFixed(4),+a[i+1].toFixed(4))
 }
 return {meshes,cells,stops,sun:direction.toArray()}
 }""")
 assert len(data['meshes']['aperture'])>50
 Path('/private/tmp/tmoca-static.json').write_text(json.dumps(data,separators=(',',':')))
 b.close()
