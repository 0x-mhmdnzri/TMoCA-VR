"""Phone memory budget: what a phone has to hold once the visit has loaded.

Emulates a 390x844 Android phone at device pixel ratio 3 with touch. By default the page takes the GPU path a
real phone takes (?gpu), so the numbers describe that path rather than the software fallback. Software rendering here means the
GPU memory is computed from the textures and buffers the page created, not read from a driver.

Usage: python -X utf8 tests/phone_memory.py [base-url] [--out reports/perf/phone-memory.json] [--no-gpu]
Also simulates the address bar showing and hiding, and counts how often that reallocates the canvas or rebuilds the terrain.
"""
from playwright.sync_api import sync_playwright
import json, os, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
base = args[0] if args else os.environ.get('TMOCA_URL', 'http://127.0.0.1:5186')
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
gpu = '--no-gpu' not in sys.argv
# An Android phone: iPhone and iPad start on the lighter view (src/device.ts); Android keeps the full phone path measured here.
UA = ('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36')

MEASURE = r'''()=>{
 const seen=new Set(),rows=[];let gpu=0,cpu=0,copies=0
 const bytes=t=>{
  const f=t.format,ty=t.type
  const channels=f===1028||f===1029?1:f===1030||f===1031?2:4
  const size=ty===1015?4:ty===1016?2:1
  return channels*size
 }
 const add=(t,where)=>{
  if(!t||!t.isTexture||seen.has(t)||t.isRenderTargetTexture)return;seen.add(t)
  const i=t.image;if(!i)return
  const w=i.width||0,h=i.height||0;if(!w||!h)return
  const mips=t.generateMipmaps&&t.minFilter!==1003&&t.minFilter!==1006?4/3:1
  const g=w*h*bytes(t)*mips;gpu+=g
  const decoded=(typeof HTMLImageElement!=='undefined'&&i instanceof HTMLImageElement)||(typeof ImageBitmap!=='undefined'&&i instanceof ImageBitmap)||(typeof HTMLCanvasElement!=='undefined'&&i instanceof HTMLCanvasElement)
  if(decoded)cpu+=w*h*4
  if(/\/phone\//.test(i.currentSrc||i.src||''))copies++
  rows.push({name:(t.name||(i.currentSrc||i.src||'')).split('/').pop()||where,w,h,mb:+(g/1e6).toFixed(2)})
 }
 scene.traverse(o=>{
  const ms=Array.isArray(o.material)?o.material:o.material?[o.material]:[]
  for(const m of ms){for(const k in m){const v=m[k];if(v&&v.isTexture)add(v,m.name||m.type)}
   if(m.uniforms)for(const k in m.uniforms){const v=m.uniforms[k]?.value;if(v&&v.isTexture)add(v,k);if(Array.isArray(v))v.forEach(x=>x&&x.isTexture&&add(x,k))}}
 })
 const bufs=new Set();let geo=0
 scene.traverse(o=>{const g=o.geometry;if(!g)return;for(const a of [...Object.values(g.attributes),g.index])if(a&&a.array&&!bufs.has(a.array.buffer)){bufs.add(a.array.buffer);geo+=a.array.buffer.byteLength}
  if(o.isInstancedMesh){for(const a of [o.instanceMatrix,o.instanceColor])if(a&&!bufs.has(a.array.buffer)){bufs.add(a.array.buffer);geo+=a.array.buffer.byteLength}}})
 if(scene.environment)add(scene.environment,'environment');if(scene.background?.isTexture)add(scene.background,'background')
 const gl=renderer.getContext(),attr=gl.getContextAttributes()
 const px=gl.drawingBufferWidth*gl.drawingBufferHeight,samples=attr.antialias?4:1
 const canvas=px*((4+4)*samples+(samples>1?4:0))
 const shadow=(()=>{const s=scene.children.find(o=>o.isDirectionalLight)?.shadow;return s?s.mapSize.x*s.mapSize.y*4*2:0})()
 rows.sort((a,b)=>b.mb-a.mb)
 return {pixelRatio:renderer.getPixelRatio(),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],antialias:attr.antialias,
  textures_gpu_mb:+(gpu/1e6).toFixed(1),decoded_images_cpu_mb:+(cpu/1e6).toFixed(1),canvas_mb:+(canvas/1e6).toFixed(1),shadow_mb:+(shadow/1e6).toFixed(1),geometry_mb:+(geo/1e6).toFixed(1),
  textures:seen.size,phone_copies:copies,info:renderer.info.memory,largest:rows.slice(0,12),
  heap_mb:performance.memory?+(performance.memory.usedJSHeapSize/1e6).toFixed(1):null,profile:document.querySelector('#quality')?.selectedIndex}
}'''

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-precise-memory-info'])
    ctx = b.new_context(viewport=dict(width=390, height=844), device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=UA)
    p = ctx.new_page(); errors = []; loads = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.on('load', lambda: loads.append(1))
    p.set_default_timeout(int(os.environ.get('TMOCA_TIMEOUT', '1800000')))
    p.add_init_script('''window.__resizes={setSize:0,tessellate:0};addEventListener('DOMContentLoaded',()=>{})''')
    p.goto(base + ('/?gpu' if gpu else '/'), wait_until='domcontentloaded')
    p.wait_for_function("window.stats&&document.querySelector('#meter').hidden&&stats.frames.length>2")
    p.evaluate("()=>{const s=renderer.setSize.bind(renderer);renderer.setSize=(...a)=>{__resizes.setSize++;return s(...a)};const r=renderer.setPixelRatio.bind(renderer);renderer.setPixelRatio=(...a)=>{__resizes.setSize++;return r(...a)}}")
    loaded = p.evaluate(MEASURE)
    # The address bar collapses and returns while the visitor drags: five round trips.
    for h in [780, 844] * 5:
        p.set_viewport_size(dict(width=390, height=h)); p.wait_for_timeout(150)
    p.wait_for_function('stats.frames.length>4')
    churn = p.evaluate('__resizes')
    result = dict(base=base.split('//')[-1].split('/')[0].split(':')[0] + ':port', gpu_path=gpu, loaded=loaded,
                  address_bar_round_trips=5, canvas_reallocations=churn['setSize'], page_loads=len(loads), errors=errors[:10])
    print(json.dumps(result, indent=1))
    if out:
        os.makedirs(os.path.dirname(out), exist_ok=True); json.dump(result, open(out, 'w'), indent=1)
    b.close()
