"""The air must add light only where a beam passes: compare frames with dust switched off, at its normal value and at eight times it.
By default SwiftShader exercises the detailed desktop path. Pass --gpu for a hardware run."""
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,io,json,numpy as np,sys
out={}
gpu='--gpu' in sys.argv
if gpu:sys.argv.remove('--gpu')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=[] if gpu else ['--enable-unsafe-swiftshader','--use-angle=swiftshader']);p=b.new_page(viewport=dict(width=800,height=512));p.set_default_timeout(300000);errors=[]
 if not gpu:p.add_init_script("const o=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(x){return x===37446?'Test GPU':o.call(this,x)}")
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
 p.route('**/*open-meteo*/**',lambda r:r.abort());p.goto(__import__('os').environ.get('TMOCA_URL','http://127.0.0.1:5186'),wait_until='domcontentloaded');p.wait_for_function("window.stats&&document.querySelector('#meter').hidden")
 if gpu:
  device=p.evaluate("""()=>{const g=document.querySelector('canvas').getContext('webgl2')
   return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
  assert not any(x in device.lower() for x in ('swiftshader','llvmpipe','software')),device
  print(device,flush=True)
  # Adaptive bypasses the volume pass even on a real GPU.
  p.evaluate("""()=>{const q=document.querySelector('#quality');q.selectedIndex=1;q.dispatchEvent(new Event('change'))}""")
 for name,stop,ms in (('atrium, winter noon','1','Date.UTC(2026,11,20,8,40)'),('gallery 2, night, lamps on','2','Date.UTC(2026,11,20,17)')):
  p.evaluate("([k,t])=>{Object.assign(environment.settings,{mode:'manual',ms:eval(t),weather:'clear',lights:'on'});environment.wake();go(k)}",[stop,ms]);p.evaluate("()=>new Promise(r=>{let n=16;const t=()=>{rig.position.x+=.0001;--n?requestAnimationFrame(t):r()};t()})");shot={}
  for s in (0,1,8):
   d=p.evaluate("s=>new Promise(r=>{tune.dust.scale=s;let n=3;const t=()=>{environment.wake();--n?requestAnimationFrame(t):r(document.querySelector('canvas').toDataURL('image/png'))};requestAnimationFrame(t)})",s);im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB');shot[s]=np.asarray(im,'f4')
   if len(sys.argv)>1:im.save(f"{sys.argv[1]}/{stop}-dust{s}.png")
  one,many=shot[1]-shot[0],shot[8]-shot[0];out[name]=dict(mean_change_normal=round(float(one.mean()),3),share_brighter_by_2_normal=round(float((one.mean(2)>2).mean()),4),mean_change_eightfold=round(float(many.mean()),3),share_brighter_by_2_eightfold=round(float((many.mean(2)>2).mean()),4))
 b.close()
print(json.dumps(out,indent=1),errors);json.dump(out,open('reports/volumetric-gpu.json' if gpu else 'reports/volumetric-check.json','w'),indent=1)
assert not errors and all(v['share_brighter_by_2_normal']>.03 and v['share_brighter_by_2_eightfold']>v['share_brighter_by_2_normal'] and abs(v['mean_change_normal'])<4 for v in out.values())
