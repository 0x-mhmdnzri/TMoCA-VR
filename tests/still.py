"""Tiled reference stills. First proves that a tiled frame equals a single-tile frame, then writes
3840x2160 (and with 'all' also 5120x2880 and 7680x4320) of the Alborz view to the gitignored
reports/BEFORE_AFTER_COMPARISONS/still/. Run against Vite on 5186."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,io,sys,time
import numpy as np
import cv2
out=Path('reports/BEFORE_AFTER_COMPARISONS/still');out.mkdir(parents=True,exist_ok=True)
sizes=[(3840,2160)]+([(5120,2880),(7680,4320)] if 'all' in sys.argv else [])
def image(url):return cv2.imdecode(np.frombuffer(base64.b64decode(url.split(',')[1]),np.uint8),cv2.IMREAD_COLOR)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=500));errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
 p.set_default_timeout(600000)
 p.goto('http://127.0.0.1:5186/?inspect',wait_until='commit')
 p.wait_for_function('window.stats&&document.querySelector("#meter").hidden')
 p.evaluate("""async()=>{
  Object.assign(environment.settings,{mode:'manual',ms:Date.parse('2026-12-21T09:00Z'),weather:'TEHRAN_CRYSTAL_CLEAR_ULTRA'});environment.wake();go('air')
  for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
  pose(17,19,17,Math.PI*.75,.05)
  for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
 }""")
 one=p.evaluate("still(1200,700,'image/png',4096)");many=p.evaluate("still(1200,700,'image/png',400)")
 assert one['tiles']==1 and many['tiles']==6,(one['tiles'],many['tiles'])
 a,c=image(one['url']).astype(float),image(many['url']).astype(float)
 diff=np.abs(a-c).mean();print('tiled vs single tile: mean |difference|',round(diff,3),'of 255')
 assert diff<1.5,diff
 for w,h in sizes:
  t=time.time();s=p.evaluate(f"still({w},{h},'image/png')")
  (out/f'alborz-{w}x{h}.png').write_bytes(base64.b64decode(s['url'].split(',')[1]))
  img=image(s['url']);assert img.shape[:2]==(h,w),img.shape
  print(w,'x',h,'tiles',s['tiles'],'tile',s['tile'],'seconds',round(time.time()-t,1))
 # the live view gets its own projection back
 assert p.evaluate('!camera.view?.enabled&&Math.abs(camera.aspect-innerWidth/innerHeight)<1e-6')
 assert not errors,errors[:3]
 b.close()
