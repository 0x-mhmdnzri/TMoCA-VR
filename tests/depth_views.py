"""Private native-resolution comparisons. Run with a built site and a tag."""
import argparse,json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

parser=argparse.ArgumentParser()
parser.add_argument('tag')
parser.add_argument('--base',default='http://127.0.0.1:5186')
parser.add_argument('--width',type=int,default=3840)
parser.add_argument('--motion',action='store_true',help='Sample a slow pan at each stop after the still')
args=parser.parse_args()
out=Path('reports/BEFORE_AFTER_COMPARISONS')/args.tag
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome')
 p=browser.new_page(viewport=dict(width=args.width,height=args.width*9//16),device_scale_factor=1)
 p.set_default_timeout(300000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:1200]) if m.type=='error' else None)
 p.goto(args.base+'/?inspect',wait_until='domcontentloaded')
 p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
 device=p.evaluate("""()=>{const gl=document.querySelector('canvas').getContext('webgl2')
 return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
 assert not any(k in device.lower() for k in ('swiftshader','llvmpipe','software')),device
 p.add_style_tag(content='body > :not(canvas){visibility:hidden!important}')
 p.evaluate("""()=>{Object.assign(environment.settings,{mode:'manual',ms:Date.parse('2026-12-21T09:00Z'),weather:'TEHRAN_CRYSTAL_CLEAR_ULTRA'});environment.wake()}""")
 # Adaptive may upscale a small buffer to a 4K viewport. Lock a native profile.
 p.evaluate("""()=>{const q=document.querySelector('#quality')
  q.selectedIndex=2;q.dispatchEvent(new Event('change'))}""")
 results={'renderer':device,'profile':'balanced'}
 for stop in ['alborz','air','entry','garden','court','1','pool','5','9']:
  frames=p.evaluate("""async k=>{if(k==="alborz"){go("air");pose(17,19,17,Math.PI*.75,.05)}else go(k)
   for(let i=0;i<9;i++)await new Promise(requestAnimationFrame)
   return stats.frames.slice(-6)}""",stop)
  assert not errors,errors
  results[stop]=dict(frameIntervalsMs=frames,medianMs=statistics.median(frames))
  print(stop,results[stop],flush=True)
  buffer=p.evaluate("()=>{const g=document.querySelector('canvas').getContext('webgl2');return [g.drawingBufferWidth,g.drawingBufferHeight]}")
  assert buffer==[args.width,args.width*9//16],buffer
  results[stop]['buffer']=buffer
  file=out/(stop+'.png')
  p.screenshot(path=file)
  with Image.open(file) as im:
   assert im.width==args.width
   if stop in ['alborz','air','entry','garden']:
    for i in range(4):
     x=i*im.width//4
     im.crop((x,im.height//4,x+im.width//4,im.height*3//4)).save(out/f'{stop}-crop-{i}.png')
  if args.motion:
   intervals=p.evaluate('''async ()=> {
    const times=[],pos=rig.position.clone(),yaw=camera.rotation.y,pitch=camera.rotation.x
    for(let i=0;i<27;i++){
     pose(pos.x,pos.y,pos.z,yaw+i*.002,pitch)
     const t=await new Promise(requestAnimationFrame)
     if(i>1)times.push(t)
    }
    return times.slice(1).map((t,i)=>t-times[i])
   }''')
   assert not errors,errors
   results[stop]['panMs']=intervals
   results[stop]['panFps']=round(1000/statistics.mean(intervals),2)
  (out/'frames.json').write_text(json.dumps(results,indent=2))
 browser.close()
